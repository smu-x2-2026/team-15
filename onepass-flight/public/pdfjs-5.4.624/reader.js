import {getDocument,GlobalWorkerOptions} from "./pdf.js";
GlobalWorkerOptions.workerSrc=new URL("./pdf.worker.js",import.meta.url).href;
window.onePassRead=data=>getDocument({
  data:new Uint8Array(data), isEvalSupported:false, useWorkerFetch:false,
  disableFontFace:true,enableXfa:false,verbosity:0
});
