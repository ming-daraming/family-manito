/*
 * 잠그기와 풀기. 웹사이트와 make/draw.js가 같이 씁니다.
 * 사람마다 쪽지 하나를 "이름 + 번호"로 잠급니다.
 */
const Lock = (() => {
  const ITERATIONS = 400000;
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  // 추첨마다 salt와 열쇠가 새로 생겨 열쇠 하나로 한 번만 잠그므로 IV는 고정해도 됩니다.
  const GCM = { name: "AES-GCM", iv: new Uint8Array(12) };

  const toText = (u8) => btoa(Array.from(u8, (b) => String.fromCharCode(b)).join(""));
  const toBytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

  async function personKey(name, pin, salt) {
    const base = await crypto.subtle.importKey("raw", enc.encode(`${name}:${pin}`), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt: toBytes(salt), iterations: ITERATIONS },
      base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  const answerKey = (raw) => crypto.subtle.importKey("raw", toBytes(raw), "AES-GCM", false, ["encrypt", "decrypt"]);

  // 길이로 내용을 짐작하지 못하도록 같은 크기로 채웁니다.
  async function seal(key, value, size) {
    const data = enc.encode(JSON.stringify(value));
    if (data.length > size) throw new Error(`내용이 너무 길어요 (${data.length} > ${size})`);
    const padded = new Uint8Array(size).fill(32);
    padded.set(data);
    return toText(new Uint8Array(await crypto.subtle.encrypt(GCM, key, padded)));
  }
  const unseal = async (key, text) => JSON.parse(dec.decode(await crypto.subtle.decrypt(GCM, key, toBytes(text))));

  // 번호가 틀리면 null
  async function openNote(data, index, pin) {
    const key = await personKey(data.names[index], pin, data.salt);
    try { return await unseal(key, data.notes[index]); } catch { return null; }
  }
  const openAnswers = async (data) => unseal(await answerKey(data.key), data.answers);

  return { toText, personKey, answerKey, seal, openNote, openAnswers };
})();

if (typeof module !== "undefined") module.exports = { Lock };
