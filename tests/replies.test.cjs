// Run with node --test tests/replies.test.cjs. No browser, audio device or external packages.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {ReplyVoice, localVoice} = require("../web/replies.js");

const zh = {lang:"zh-CN", name:"Tingting", localService:true};
const en = {lang:"en-US", name:"Samantha", localService:true};
const remote = {...zh, name:"Network voice", default:true, localService:false};
const answer = {text:"你喜欢喝茶。", lang:"zh-CN"};

function player(t, voices = [remote, en, zh]) {
  const synth = new EventTarget();
  const spoken = [];
  synth.getVoices = () => voices;
  synth.speak = utterance => { spoken.push(utterance); utterance.onstart(); };
  synth.cancel = () => { synth.cancels++; };
  synth.cancels = 0;
  const voice = new ReplyVoice(() => {}, {
    speechSynthesis:synth, SpeechSynthesisUtterance:class { constructor(text){ this.text = text; } }
  });
  t.after(() => voice.stop());
  return {voice, synth, spoken};
}

test("only local voices in the requested language can receive reply text", () => {
  assert.equal(localVoice([remote, en], "zh-CN"), undefined);
  assert.equal(localVoice([remote, en, zh], "zh-CN"), zh);
  assert.equal(localVoice([zh, en], "en-US"), en);
  assert.equal(localVoice([{...en, lang:"en_GB"}], "en-US").lang, "en_GB");
});

test("late voice lists play the current reply exactly once", t => {
  const voices = [remote];
  const {voice, synth, spoken} = player(t, voices);
  voice.play(answer);
  assert.equal(spoken.length, 0);
  voice.stop();
  voices.push(zh);
  synth.dispatchEvent(new Event("voiceschanged"));
  assert.equal(spoken.length, 0);
  voices.pop();
  voice.play(answer);
  voices.push(zh);
  synth.dispatchEvent(new Event("voiceschanged"));
  synth.dispatchEvent(new Event("voiceschanged"));
  assert.equal(spoken.length, 1);
  assert.equal(spoken[0].text, answer.text);
  assert.equal(spoken[0].voice, zh);
  spoken[0].onend();
  assert.equal(voice.active, null);
  assert.equal(synth.cancels, 0);
});

test("a stale end or error cannot cancel another speaker's playback", t => {
  const {voice, synth, spoken} = player(t);
  voice.play(answer);
  const {onend, onerror} = spoken[0];
  voice.play({text:"You prefer tea.", lang:"en-US"});
  onend();
  onerror();
  assert.equal(synth.cancels, 1);
  assert.equal(spoken[1].voice, en);
  assert.equal(voice.speaking, true);
  assert.equal(voice.error, "");
  spoken[1].onerror();
  assert.equal(voice.speaking, false);
  assert.match(voice.error, /Replay/);
});

test("suppress echo, brief noises and the tail, even on tracks without cancellation", t => {
  const {voice, spoken} = player(t);
  voice.play(answer);
  for (let i = 0; i < 30; i++) {
    assert.deepEqual(voice.filterMic(i, .04, .2, .005, false), []);
    assert.deepEqual(voice.filterMic(i, .04, .025, .005, true), []);
  }
  assert.deepEqual(voice.filterMic(1, .04, .1, .005, true), []);
  assert.deepEqual(voice.filterMic(2, .04, 0, .005, true), []);
  assert.equal(voice.speaking, true);
  spoken[0].onend();
  assert.deepEqual(voice.filterMic(3, .04, .1, .005, true), []);
  voice.quietUntil = 0;
  assert.deepEqual(voice.filterMic(4, .04, .1, .005, true), [4]);
});

test("sustained speech interrupts and preserves the start of the next question", t => {
  const {voice, synth} = player(t);
  voice.play(answer);
  const received = [1,2,3,4,5,6].flatMap(frame => voice.filterMic(frame, .04, .1, .005, true));
  assert.deepEqual(received, [1,2,3,4,5,6]);
  assert.equal(synth.cancels, 1);
  assert.equal(voice.active, null);
});

test("text stays usable when speech synthesis is missing or blocked", t => {
  const none = new ReplyVoice(() => {}, {});
  none.play(answer);
  assert.match(none.error, /unavailable/);
  const {voice, synth} = player(t);
  synth.speak = () => { throw new Error("blocked"); };
  voice.play(answer);
  assert.equal(voice.active, null);
  assert.match(voice.error, /Replay/);
});
