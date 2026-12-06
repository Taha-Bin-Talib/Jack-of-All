import React from 'react';
import { StyleSheet, View } from 'react-native';
import { act } from '../net';
import { AppText, CardHand, DealFx, FlipCard, Fly, GameActionButton, GamePanel, GameTable, Geo, NoticeBar, PileStack, PlayerStatus, PlayingCard, TurnIndicator, VisibilityTag, borders, colors, radii, spacing, useFlights, useGameNotice } from '../design';
import { fontFamily } from '../design/typography';
import { playSfx, useGameSfx } from '../sfx';
import { Suit, nameOf } from '../ui';
import type { RoomState } from '../types';

const SYM: Record<string, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
const NAME: Record<string, string> = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
const red = (s: string) => s === 'H' || s === 'D';

/* when a trick is finished its four cards fly off the table towards the player who won it */
function Fx({ geo, g }: { geo: Geo; g: any }) {
  const { push, layer } = useFlights();
  const prev = React.useRef<{ plays: any[]; winner: string | null }>({ plays: [], winner: null });
  const n = g.trick ? g.trick.plays.length : 0;
  React.useEffect(() => {
    const p = prev.current;
    if (p.plays.length === 4 && n < 4 && p.winner) {
      const wi = geo.idx(p.winner), s = geo.seat(wi);
      const out = { x: geo.cx + (s.x - geo.cx) * 1.45, y: geo.cy + (s.y - geo.cy) * 1.45 };           // just past the winner's seat
      playSfx('play');
      push(p.plays.map((pl: any, k: number) => ({ from: geo.slot(geo.idx(pl.pid)), to: out, w: geo.cw, id: pl.card, back: false, delay: k * 70, duration: 560, fade: true, spin: (k % 2 ? 1 : -1) * 160 })));
    }
    prev.current = { plays: g.trick ? g.trick.plays.slice() : [], winner: g.trick ? g.trick.winner : null };
  }, [n, g.dealNo, g.stage]);
  return <>{layer}</>;
}

/* The Rung flashcards: four face-down cards; tap one to turn it over and confirm it as the trump suit */
function TrumpPick({ onPick }: { onPick: (s: string) => void }) {
  const [sel, setSel] = React.useState<string | null>(null);
  return (
    <GamePanel title="Name the Rung — tap a card to turn it over">
      <View style={st.flash}>
        {['S', 'H', 'D', 'C'].map(s => (
          <View key={s} style={[st.fc, sel === s && st.fcSel]}>
            {sel === s ? <FlipCard key={s} id={'14' + s} width={50} /> : <PlayingCard faceDown width={50} onPress={() => setSel(s)} />}
          </View>
        ))}
      </View>
      <AppText variant="bodySm" tone="muted" style={{ textAlign: 'center', marginTop: spacing.sm }}>{sel ? `${NAME[sel]} ${SYM[sel]} — confirm to make it the Rung` : 'You have seen only your first five cards.'}</AppText>
      <GameActionButton title={sel ? `Make ${NAME[sel]} the Rung` : 'Pick a suit'} disabled={!sel} style={{ marginTop: spacing.sm }} onPress={() => sel && onPick(sel)} />
    </GamePanel>
  );
}

/* Rung (Court Piece): partners across the table, a trump suit, tap a card to play it. */
export default function Rung({ room }: { room: RoomState }) {
  const g = room.g, me = room.you.id, P = room.players, y = g.you;
  const myTurn = g.stage === 'turn' && g.turn === me;
  const { notice, show } = useGameNotice();
  useGameSfx(g, me);
  const spec = !!room.you.spectator, mt: number = g.team != null ? g.team : 0;
  const plays: any[] = g.trick ? g.trick.plays : [];
  const nPlays = React.useRef(plays.length);
  React.useEffect(() => { if (plays.length > nPlays.current) playSfx('play'); nPlays.current = plays.length; }, [plays.length]);
  const fresh = g.trickNo === 0 && plays.length === 0;
  const teamName = (t: number) => (spec ? `Team ${t + 1}` : t === mt ? 'Us' : 'Them');
  const partner = (id: string) => g.teams.find((t: string[]) => t.includes(id));
  const lead = g.trick && g.trick.leadSuit && g.stage === 'turn' ? g.trick.leadSuit : null;
  const hint = g.stage === 'trump' ? (y.choose ? 'You name the Rung — look at your five cards' : `${nameOf(P, g.callerId)} is choosing the Rung…`)
    : g.stage === 'turn' ? (myTurn ? (lead ? `Your turn · follow ${SYM[lead]}` : 'Your turn · lead any card') : g.turn ? `${nameOf(P, g.turn)}'s turn` : '')
    : g.stage === 'settle' && g.trick?.winner ? `${nameOf(P, g.trick.winner)} wins the trick` : '';
  const invalid = () => show(!myTurn ? 'Wait for your turn.' : lead ? `Follow suit — play a ${NAME[lead]} card.` : 'You can’t play that card.');
  return (
    <View style={{ flex: 1, gap: spacing.md, paddingBottom: spacing.md }}>
      <View style={st.hud}>
        {[0, 1].map(t => (
          <React.Fragment key={t}>
            {t === 1 && (
              <View style={st.rung} accessibilityLabel={g.trump ? `Rung is ${NAME[g.trump]}` : 'Rung not chosen yet'}>
                {g.trump ? <Suit s={g.trump} size={28} color={red(g.trump) ? colors.table.bad : colors.text} /> : <AppText variant="title" tone="muted">–</AppText>}
                <AppText variant="caption" tone="muted">Rung</AppText>
              </View>
            )}
            <View style={[st.team, !spec && t === mt && { borderColor: colors.gold }]}>
              <AppText variant="label" tone="muted">{teamName(t)}</AppText>
              <AppText style={st.big}>{g.score[t]}<AppText variant="caption" tone="muted"> pts</AppText></AppText>
              <AppText variant="caption" tone="muted">{g.doubleSir ? `${g.tricks[t]} collected` : `${g.tricks[t]} ${g.tricks[t] === 1 ? 'trick' : 'tricks'}`}</AppText>
            </View>
          </React.Fragment>
        ))}
      </View>
      <View style={{ flex: 1 }}>
        <GameTable players={P} meId={me} tone="thulla">
          {geo => (
            <>
              {g.doubleSir && g.pile > 0 && <PileStack geo={geo} count={g.pile} />}
              <TurnIndicator geo={geo} i={geo.idx(g.turn || '')} />
              {P.map((p, i) => {
                const sd = g.seats.find((x: any) => x.id === p.id), play = plays.find((q: any) => q.pid === p.id);
                const mate = !spec && partner(p.id) === g.teams[mt] && p.id !== me;
                return (
                  <React.Fragment key={p.id}>
                    <PlayerStatus geo={geo} i={i} name={p.name} count={sd?.count} me={p.id === me} off={!p.connected} active={g.turn === p.id}
                      badge={mate ? 'partner' : g.dealerId === p.id ? 'dealer' : undefined}
                      timerMs={g.timer && g.timer.pid === p.id ? g.timer.ms : null} />
                    {play && <Fly key={g.dealNo + play.card} from={geo.seat(i)} to={geo.slot(i)} w={geo.cw} id={play.card} back={false} duration={340}
                      rot={Math.round(-Math.cos(geo.deg(i) * Math.PI / 180) * 20 + (i % 2 ? 6 : -6))} />}
                  </React.Fragment>
                );
              })}
              <DealFx geo={geo} run={fresh} />
              <Fx geo={geo} g={g} />
            </>
          )}
        </GameTable>
      </View>

      <AppText variant="title" style={st.hint} numberOfLines={2}>{hint}</AppText>
      <NoticeBar notice={notice} />
      {g.stage === 'deal' && g.res && (
        <GamePanel title={g.res.court ? 'COURT!' : 'Deal over'}>
          <AppText variant="bodySm" style={{ textAlign: 'center' }}>{`${spec ? `Team ${g.res.team + 1}` : g.res.team === mt ? 'Your team' : 'The opponents'} won ${g.res.tricks[g.res.team]}–${g.res.tricks[1 - g.res.team]} (+${g.res.pts}). Match ${g.score[0]}–${g.score[1]}, first to ${g.target}.`}</AppText>
        </GamePanel>
      )}
      {y.choose && <TrumpPick onPick={s => act('trump', { suit: s })} />}

      {spec ? <VisibilityTag kind="public" text="You’re spectating — no cards are shown" /> : (
        <View style={{ gap: spacing.sm }}>
          <VisibilityTag kind="private" text="Your hand · only you" />
          <CardHand cards={y.hand} legal={myTurn ? y.legal : undefined} animateIn={fresh} onTap={c => (myTurn ? act('play', { card: c }) : invalid())} onInvalid={invalid} />
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  hud: { flexDirection: 'row', gap: spacing.sm, alignItems: 'stretch', paddingTop: spacing.sm },
  rung: { width: 72, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: radii.md, backgroundColor: colors.bgAlt, borderWidth: borders.hair, borderColor: colors.line },
  team: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radii.md, borderWidth: 1, borderColor: colors.line, backgroundColor: 'rgba(14,30,25,.6)' },
  big: { fontFamily: fontFamily.bold, fontSize: 22, color: colors.gold },
  hint: { textAlign: 'center', minHeight: 24, fontFamily: fontFamily.semibold },
  badge: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: colors.goldDim, backgroundColor: 'rgba(14,30,25,.7)' },
  flash: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md },
  fc: { padding: 3, borderRadius: radii.md, borderWidth: 2, borderColor: 'transparent' },
  fcSel: { borderColor: colors.gold },
});
