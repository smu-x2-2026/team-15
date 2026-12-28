// The flight data plan accepts one request per second, so lookups wait for their turn.
const gap = 1100;
let nextAt = 0;
function wait(ms:number, signal:AbortSignal) {
  return new Promise<void>((resolve,reject)=>{
    signal.throwIfAborted();
    const stop = ()=>{clearTimeout(timer);reject(signal.reason);};
    const timer = setTimeout(()=>{signal.removeEventListener("abort",stop);resolve();},ms);
    signal.addEventListener("abort",stop,{once:true});
  });
}
async function turn(signal:AbortSignal) {
  const now = Date.now();
  const at = Math.max(now,nextAt);
  nextAt = at+gap;
  if (at>now) await wait(at-now,signal);
}
export async function lookupFlight(number:string, date:string, signal:AbortSignal) {
  const address = "/api/flight?"+new URLSearchParams({number,date});
  await turn(signal);
  const response = await fetch(address,{signal,cache:"no-store"});
  if (response.status!==429) return response;
  // Someone else may have used this second. Ask once more, then report the limit.
  await turn(signal);
  return fetch(address,{signal,cache:"no-store"});
}
