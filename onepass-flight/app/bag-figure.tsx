import { validSize, type BagSize } from "../lib/bag-size";

type Props = { name:string; bag:{h:string;w:string;d:string}; base:BagSize|null };
const ribs = [0.2,0.35,0.5,0.65,0.8];

export function BagFigure({name,bag,base}:Props) {
  const size = (key:keyof BagSize, label:string) => {
    if (validSize(bag[key])) return {label, value:+bag[key]+" cm", own:true};
    return base ? {label:label+" 기준", value:base[key]+" cm", own:false} : {label, value:"", own:false};
  };
  const [height,width,depth] = [size("h","높이"),size("w","너비"),size("d","깊이")];
  const text = ({label,value,own}:typeof height, x:number, y:number) => <text x={x} y={y} textAnchor="end" fontSize="15" fill="#36566b">
    {label}
    {value && <tspan x={x} dy="19" fontSize="17" fontWeight="bold" fill={own?"#112d42":"#507082"}>{value}</tspan>}
  </text>;
  return <figure className="mx-auto w-full max-w-[230px]">
    <svg viewBox="0 0 272 316" className="block w-full" role="img"
      aria-label={`${name} 크기 그림 · ${[height,width,depth].map(s=>(s.label+" "+s.value).trim()).join(", ")}`}>
      <g fill="none" stroke="#9fb4c2" strokeWidth="7" strokeLinecap="round">
        <path d="M181 88V36M217 106V54"/>
      </g>
      <path d="M179 32L219 52" stroke="#1d3557" strokeWidth="12" strokeLinecap="round"/>
      {[[133,238],[191,267],[243,243]].map(([x,y])=><g key={x}>
        <circle cx={x} cy={y} r="10" fill="#1d3557"/><circle cx={x} cy={y} r="4" fill="#c6d9e4"/>
      </g>)}
      <g strokeWidth="12" strokeLinejoin="round">
        <path d="M200 137L248 110V232L200 259Z" fill="#2a6fc9" stroke="#2a6fc9"/>
        <path d="M124 99L172 72L248 110L200 137Z" fill="#4a90e2" stroke="#4a90e2"/>
        <path d="M124 99L200 137V259L124 221Z" fill="#7db4f5" stroke="#7db4f5"/>
      </g>
      <path d="M166 98L200 115" stroke="#1d3557" strokeWidth="8" strokeLinecap="round"/>
      <g stroke="#1d3557" strokeWidth="4" strokeLinecap="round">
        {ribs.map(t=><path key={t} d={`M${124+76*t} ${119+38*t}V${201+38*t}`}/>)}
      </g>
      <g fill="none" stroke="#507082" strokeWidth="1.5">
        <path d="M108 82L160 53M105 76L111 88M157 47L163 59"/>
        <path d="M100 94V246M94 94H106M94 246H106"/>
        <path d="M110 254L186 292M107 260L113 248M183 298L189 286"/>
      </g>
      {text(depth,122,42)}
      {text(height,88,164)}
      {text(width,134,288)}
    </svg>
    {base && ![height,width,depth].every(s=>s.own) && <figcaption className="text-center text-xs text-[#507082]">기준은 이번 여행의 기내 가방 크기예요.</figcaption>}
  </figure>;
}
