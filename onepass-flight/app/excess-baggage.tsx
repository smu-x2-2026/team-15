import { policy } from "../lib/extra-airlines";
import type { Flight } from "../lib/flight";
import { airFrance, common, jejuAir, koreanAir, won } from "../lib/airline-rules";
import { isKoreanAirFlight, koreanAirAllowance, koreanAirFares } from "../lib/korean-air-baggage";
import { airFranceFares, isAirFranceLisbon } from "./air-france-baggage";
import { isJejuAirDomestic, jejuAirFares } from "./jeju-air-baggage";

const { checkedMaxKg: maxKg, checkedSumCm: sumCm } = common;

type Guide = {
  fareLabel: string;
  extra: string;
  weight: string;
  size: string;
  both: string;
  purchase: string;
  links: { href: string; label: string }[];
};

function guideFor(flight: Flight, fare: string): Guide | null {
  if (flight.codeshare === true) return null;
  if (isJejuAirDomestic(flight)) {
    const selected = jejuAirFares.find(({ id }) => id === fare);
    if (!selected) return null;
    const { online, airportPerKg } = jejuAir.fees;
    return {
      fareLabel: selected.label,
      extra: selected.checkedKg
        ? `가방을 더 부쳐도 총 ${selected.checkedKg} kg 이내라면 무게 초과 요금이 없어요. 초과분은 온라인에서 ${online.extraKg} kg당 ${won(online.extraPrice)}에 사전 구매할 수 있어요.`
        : `무료 위탁이 없는 운임이에요. 온라인에서 최초 ${online.firstKg} kg은 ${won(online.firstPrice)}, 이후 추가 ${online.extraKg} kg은 ${won(online.extraPrice)}이에요.`,
      weight: `무료·구매 허용량을 넘으면 공항에서 초과 1 kg당 ${won(airportPerKg)}이에요. 가방 하나는 최대 ${maxKg} kg까지 맡길 수 있어요.`,
      size: `가방 하나의 세 변 합은 ${sumCm} cm 이내여야 해요. 더 큰 가방은 일반 위탁 기준을 초과하므로 특수 수하물 접수가 가능한지 제주항공에 문의하세요.`,
      both: `가방 크기가 ${sumCm} cm를 넘으면 초과 무게를 결제해도 일반 위탁이 가능해지지 않아요. 가방을 바꾸거나 특수 수하물로 접수할 수 있는지 먼저 확인하세요.`,
      purchase: `제주항공 앱·웹의 마이페이지 → 예약 조회 → 부가서비스 구매에서 출발 ${online.hoursBefore}시간 전까지 사전 수하물을 구매하세요. 공항에선 위탁 카운터에서 결제할 수 있어요.`,
      links: [{ href: jejuAir.sources.fees, label: "제주항공 요금표" }, { href: jejuAir.sources.purchase, label: "제주항공 사전 구매" }],
    };
  }
  if (isAirFranceLisbon(flight)) {
    const selected = airFranceFares.find(({ id }) => id === fare);
    if (!selected) return null;
    const free = selected.checkedPieces, perBag = airFrance.checkedPerBagKg;
    const { maxSumCm, onlineHoursBefore } = airFrance.fees;
    return {
      fareLabel: selected.label,
      extra: `${free ? `무료 ${free}개를 넘는 ${free === 1 ? "두 번째 " : ""}가방부터` : "무료 위탁이 없어 첫 가방부터"} 추가 수하물 구매가 필요해요. 일반석 추가 가방은 1개당 ${perBag} kg·세 변 합 ${sumCm} cm 이내가 기준이에요. 금액은 예약 관리에서 확인할 수 있어요.`,
      weight: `${perBag} kg을 넘고 ${maxKg} kg 이하면 여정별 무게 초과 요금을 공항 카운터에서 결제해요. ${maxKg} kg을 넘는 가방은 짐을 나누거나 항공 화물 운송을 확인하세요.`,
      size: `세 변 합이 ${sumCm} cm를 넘고 ${maxSumCm} cm 이하면 공항 대형 수하물 카운터에서 여정별 요금을 내고 맡겨요. ${maxSumCm} cm 초과는 항공 화물 안내를 확인하세요.`,
      both: "무게와 크기가 모두 초과하면 공항에서 두 항목의 적용 요금과 접수 가능 여부를 확인하세요.",
      purchase: `추가 가방은 에어프랑스 예약 관리에서 출발 ${onlineHoursBefore}시간 전까지 구매할 수 있어요. 무게·크기 초과는 공항에서 처리해요.`,
      links: [{ href: airFrance.sources.fees, label: "에어프랑스 초과·구매 안내" }],
    };
  }
  if (!isKoreanAirFlight(flight)) return null;
  const selected = koreanAirFares(flight).find(({ id }) => id === fare);
  if (!selected) return null;

  const allowance = koreanAirAllowance(flight, selected.id);
  if (allowance.checkedLabel === "국내선") {
    return {
      fareLabel: selected.label,
      extra: `가방을 더 부쳐도 ${allowance.checked?.allowance}라면 무게 초과 요금이 없어요. 국내선은 가방들의 총무게를 기준으로 확인해요.`,
      weight: `공항에서 무료 허용량을 초과한 1 kg당 ${won(koreanAir.fees.domesticPerKg)}이 부과돼요.`,
      size: `무료 위탁 규격은 가방당 세 변 합 ${sumCm} cm 이내예요. 더 큰 짐은 출발 전에 대한항공에 위탁 가능 여부와 요금을 확인하세요.`,
      both: "초과 무게 요금과 별도로 큰 가방이 실릴 수 있는지 출발 전에 확인하세요.",
      purchase: "공항 대한항공 카운터에서 가방을 부칠 때 초과분을 결제하세요.",
      links: [{ href: koreanAir.sources.domesticFees, label: "대한항공 국내선 요금표" }],
    };
  }

  const parisEconomy = flight.departure.code === "ICN" && flight.arrival.code === "CDG" &&
    (fare === "saver" || fare === "economy");
  // Unknown regions have no checked rule; the per-bag weight is the same on every international route.
  const baseWeight = koreanAir.checked.international[selected.id as keyof typeof koreanAir.checked.international].perBagKg;
  const { secondBag, nextBag, heavy, large } = koreanAir.fees.parisEconomy;
  return {
    fareLabel: selected.label,
    extra: parisEconomy
      ? `무료 1개를 넘으면 2번째 가방 ${won(secondBag)}, 3번째부터는 개당 ${won(nextBag)}이에요.`
      : `${allowance.checked ? `무료 허용량(${allowance.checked.allowance})을 넘으면` : "전자항공권의 위탁 허용량을 넘으면"} 개수 초과 요금이 붙어요. 이 구간과 운임의 금액은 공식 요금표에서 확인하세요.`,
    weight: parisEconomy
      ? `가방 하나가 ${heavy.fromKg}~${heavy.toKg} kg이면 ${won(heavy.price)}이에요. ${heavy.toKg} kg을 넘으면 접수가 제한될 수 있으니 먼저 항공사에 확인하세요.`
      : `기본 운임의 가방당 ${baseWeight} kg을 넘으면 무게 초과 요금 대상이에요. 구매한 항공권의 허용량과 구간별 요금표를 확인하세요.`,
    size: parisEconomy
      ? `가방 하나의 세 변 합이 ${large.fromCm}~${large.toCm} cm이면 ${won(large.price)}이에요. ${large.toCm} cm를 넘는 일반 짐은 위탁할 수 없어요.`
      : `가방 하나의 세 변 합이 ${sumCm} cm를 넘으면 크기 초과 요금이나 운송 제한이 적용될 수 있어요. 공식 요금표에서 확인하세요.`,
    both: "개수·무게·크기 초과 요금은 각각 적용돼요. 가방 하나가 여러 기준을 넘으면 해당 항목을 모두 확인하세요.",
    purchase: "대한항공 나의 여행 → 예약 상세 → 초과 수하물에서 추가 가방의 사전 구매 가능 여부를 확인하세요. 무게·크기 초과는 위탁 카운터에 문의하세요.",
    links: [{ href: koreanAir.sources.fees, label: "대한항공 구간별 요금표·계산기" }, { href: koreanAir.sources.purchase, label: "대한항공 사전 구매" }],
  };
}

export function ExcessBaggage({ segments }: { segments: { id: string; flight: Flight; fare: string }[] }) {
  return (
    <details className="my-5 rounded-2xl border border-[#dfebf1] bg-white">
      <summary className="cursor-pointer rounded-2xl p-4 text-base font-bold hover:bg-[#eef5f8] sm:px-5">초과 수하물 요금과 추가 구매 방법</summary>
      <div className="grid items-start gap-4 border-t border-[#dfebf1] p-4 sm:p-5" aria-live="polite">
        {segments.map(({ id, flight, fare }, index) => {
          const guide = guideFor(flight, fare);
          const info = policy(flight);
          return (
            <section className="min-w-0 rounded-xl border border-[#dfebf1] p-4" key={id}>
              <h3 className="font-bold">구간 {index + 1} · {flight.number} · {flight.departure.code} → {flight.arrival.code}</h3>
              {info && !flight.codeshare ? <p className="mt-2 text-sm leading-6">이 구간의 추가 요금은 예약 내역에서 확인하세요. <a className="underline" href={info.source} target="_blank" rel="noreferrer">{info.sourceLabel}</a></p> : guide ? <>
                <p className="mt-1 text-sm text-[#507082]">{guide.fareLabel} · 일반 위탁 수하물</p>
                <dl className="mt-3 grid gap-3 text-sm leading-relaxed sm:grid-cols-2">
                  {[
                    ["가방을 더 부치면?", guide.extra],
                    ["무게만 초과하면?", guide.weight],
                    ["크기만 초과하면?", guide.size],
                    ["무게와 크기를 둘 다 초과하면?", guide.both],
                  ].map(([label, answer]) => <div key={label} className="rounded-xl bg-[#f4f8fa] p-3.5">
                    <dt className="font-bold">{label}</dt><dd className="mt-1 text-[#395766]">{answer}</dd>
                  </div>)}
                </dl>
                <p className="mt-3 text-sm leading-relaxed text-[#395766]"><strong>구매 방법</strong> · {guide.purchase}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                  {guide.links.map(({ href, label }) => <a className="underline underline-offset-4" key={href} href={href} rel="noreferrer" target="_blank">{label}</a>)}
                </div>
              </> : <p className="mt-2 text-sm leading-relaxed text-[#395766]">
                {flight.codeshare === true ? "공동운항편은 예약 확인서에 표시된 항공사에서 초과 요금을 확인하세요." :
                  fare ? "이 구간의 초과 요금은 항공사에서 확인하세요." :
                  "내 일정에서 이 항공편을 수정해 좌석을 입력하세요. 좌석 구분이 없는 구간은 항공사에서 확인할 수 있어요."}
              </p>}
            </section>
          );
        })}
        <p className="text-sm text-[#507082]">표시 금액은 항공사 공개 요금이에요. 결제 전에 해당 예약의 최종 금액을 확인하세요.</p>
      </div>
    </details>
  );
}
