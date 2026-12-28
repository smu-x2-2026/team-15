import {parseTicket,type Ticket} from "./ticket-parser";

type TextItem = {str:string; transform:number[]};
type PdfJob = {
  promise:Promise<{numPages:number;getPage:(i:number)=>Promise<{getTextContent:()=>Promise<{items:TextItem[]}>;cleanup:()=>void}>}>;
  destroy:()=>Promise<void>;
};
type Reader = (data:ArrayBuffer)=>PdfJob;
let loaded: Promise<Reader> | undefined;

function loadReader(){
  if (!loaded) loaded=new Promise<Reader>((resolve,reject)=>{
    const script=document.createElement("script");
    script.type="module";
    script.src="/pdfjs-5.4.624/reader.js";
    script.onload=()=>{
      const read=(window as Window & {onePassRead?:Reader}).onePassRead;
      if (read) resolve(read);
      else {loaded=undefined;reject(new Error("module"));}
    };
    script.onerror=()=>{loaded=undefined;reject(new Error("module"))};
    document.head.appendChild(script);
  });
  return loaded;
}

// Rebuild table rows even when a PDF writes each column separately.
export function pageLines(items:TextItem[]) {
  const points=items.filter(item=>item.str?.trim()).map(item=>({
    text:item.str,x:item.transform[4],y:item.transform[5],
  })).sort((a,b)=>b.y-a.y);
  const rows:typeof points[]=[];
  for(const p of points){
    const line=rows[rows.length-1];
    if(!line || Math.abs(line[0].y-p.y)>3) rows.push([p]);
    else line.push(p);
  }
  return rows.map(line=>line.sort((a,b)=>a.x-b.x).map(p=>p.text).join(" ")).join("\n");
}

export async function importTickets(files:File[]) {
  const tickets:Ticket[]=[];
  const notes:string[]=[];
  const read=await loadReader();
  for(const [index,file] of files.entries()){
    const label=`PDF ${index+1}`;
    if(file.size>15*1024*1024){notes.push(label+" · 15 MB 이하 파일을 선택하세요.");continue;}
    let job:PdfJob|undefined;
    try {
      job=read(await file.arrayBuffer());
      const pdf=await job.promise;
      if(pdf.numPages>30){notes.push(label+" · 30쪽 이하로 나눠 주세요.");continue;}
      const found:Ticket[]=[];
      let hasText=false;
      for(let i=1;i<=pdf.numPages;i++){
        const page=await pdf.getPage(i);
        const text=pageLines((await page.getTextContent()).items);
        page.cleanup();
        if(text.trim()) hasText=true;
        found.push(...parseTicket(text));
      }
      if(!found.length) notes.push(label+(hasText?" · 항공편을 찾지 못했어요. 직접 입력하세요.":" · 글자를 읽지 못했어요. 스캔본은 직접 입력하세요."));
      else tickets.push(...found);
    } catch(e){
      notes.push(label+(e instanceof Error && e.name==="PasswordException"?" · 암호가 걸린 PDF예요. 직접 입력하세요.":" · 읽지 못했어요. 파일 형식을 확인하거나 직접 입력하세요."));
    } finally {await job?.destroy().catch(()=>{});}
  }
  return {tickets,notes};
}
