// Keeps one press from doing two things: answering a question nobody has read, opening the talk again that it has just closed,
// swinging the sword that hangs on the same key.
//
// A lock of fixed length does not help. Two games that had one of 250 ms still took answers unread at six presses a second,
// because the next press came after the lock. So the gate asks how long it was quiet BEFORE a press. Someone who has read presses after a pause
// and is never held up; someone who hammers the key is never quiet.
//
//   const gate = pressGate()
//   addEventListener('keydown', (e) => { if (e.repeat || !TALK_KEYS.has(e.code)) return
//     const now = performance.now()
//     gate.press(now)                                    // first of all, and for every press, also those that lead to nothing: every key that confirms, every click, every tap
//     if (talk?.answers) { if (gate.mayChoose()) choose(selected); else nod() }   // nod(): the answers move a little. A press that is refused without a sign feels like a broken key
//     else if (talk) next()
//     else if (near?.talks) { if (gate.mayTalk(near)) open(near) }
//     else if (gate.mayAct(now)) near ? take(near) : swing() })                   // all that is no talk asks this and nothing else
//   gate.asked(performance.now())                        // when the answers appear
//   gate.closed(performance.now(), person)               // when the talk ends, with whom it was: everybody else can be spoken to at once
//
// An answer that costs something or cannot be taken back gets one thing more: nothing is selected when the answers appear, so the talk key alone
// chooses nothing until an arrow, a number or the mouse has picked. At two presses a second no gate can tell reading from hammering.
export function pressGate({ choose = 350, again = 400, act = 300 } = {}) {
  let last = -Infinity, quiet = Infinity, run = -Infinity, asked = -Infinity, closed = -Infinity, partner
  return {
    press(now) { quiet = now - last; last = now; if (quiet >= again) run = now }, // `run`: when this row of quick presses began
    asked(now) { asked = now },
    closed(now, who) { closed = now; partner = who },
    mayChoose: () => quiet >= choose && last - asked >= choose,
    mayTalk: (who) => who !== partner || run > closed,
    mayAct: (now) => now - closed >= act,
  }
}
