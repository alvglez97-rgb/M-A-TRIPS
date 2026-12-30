// Local OCR session. Lazy-load assets, reuse one worker for scanned PDF pages, and discard it after reading.
const lib = new URL('./lib/ocr/', import.meta.url);
export const OCR_LIMITS=Object.freeze({bytes:10*1024*1024,pixels:24e6,side:2600,chars:16000,pages:5,timeout:90000});
const localOptions = {
 workerPath:new URL('worker.min.js',lib).href, corePath:new URL('tesseract-core-lstm.js',lib).href,
 langPath:lib.href.replace(/\/$/,''), workerBlobURL:false, cacheMethod:'none', gzip:true,
};
export function createReservationOCR({signal,onProgress=()=>{},createWorker,options=localOptions}={}){
 let worker=null,starting=null,closed=false,interrupt=null;
 const close=async()=>{if(closed)return;closed=true;signal?.removeEventListener('abort',abort);interrupt?.(new Error('Lectura cancelada.'));if(worker)await worker.terminate().catch(()=>{});worker=null};
 const abort=()=>{void close()};
 signal?.addEventListener('abort',abort,{once:true});
 if(signal?.aborted)void close();
 const awaitBounded=async(promise)=>{
  let timer;const stop=new Promise((_,reject)=>{interrupt=reject;timer=setTimeout(()=>{reject(new Error('El OCR ha tardado demasiado. Prueba con una imagen más pequeña.'));void close()},OCR_LIMITS.timeout)});
  try{return await Promise.race([promise,stop])}finally{clearTimeout(timer);interrupt=null}
 };
 const init=async()=>{
  if(closed)throw new Error('Lectura cancelada.');
  if(!starting)starting=Promise.resolve().then(async()=>{const factory=createWorker||(await import('./lib/ocr/tesseract.esm.min.mjs')).default.createWorker;if(closed)throw new Error('Lectura cancelada.');return factory('spa+eng',1,{...options,logger:m=>{if(!closed)onProgress(m.status==='recognizing text'?'recognizing':'loading',Math.max(0,Math.min(1,Number(m.progress)||0)))},errorHandler:()=>{}})}).then(async w=>{if(closed){await w.terminate().catch(()=>{});throw new Error('Lectura cancelada.')}worker=w;return w});
  return awaitBounded(starting);
 };
 const recognize=async image=>{
  if(closed)throw new Error('Lectura cancelada.');
  const w=await init();
  if(closed)throw new Error('Lectura cancelada.');
  const result=await awaitBounded(w.recognize(image,{}, {text:true}));
  const text=String(result?.data?.text||'').trim();
  if(text.length>OCR_LIMITS.chars)throw new Error('El documento contiene demasiado texto. Selecciona una sola reserva.');
  return {text,confidence:Number(result?.data?.confidence)||0};
 };
 return {recognize,close};
}
export async function readReservationImage(file,{signal,onProgress}={}){
 if(!file||!file.size||file.size>OCR_LIMITS.bytes)throw new Error('Elige una imagen de hasta 10 MB.');
 // Whitelist raster formats; never load SVG/HTML, or URLs from document contents.
 const supported= /^image\/(jpeg|png|webp)$/i.test(file.type)||(!file.type&&/\.(jpe?g|png|webp)$/i.test(file.name||''));
 if(!supported)throw new Error('Elige una imagen JPG, PNG o WebP. Si es HEIC, expórtala como JPG.');
 if(signal?.aborted)throw new Error('Lectura cancelada.');
 let image,canvas,objectURL,ocr;
 try {
  if(typeof createImageBitmap==='function'){try{image=await createImageBitmap(file)}catch(_){}}
  if(!image){objectURL=URL.createObjectURL(file);image=new Image();image.src=objectURL;await image.decode()}
  const w=image.width,h=image.height;if(!w||!h||w*h>OCR_LIMITS.pixels)throw new Error('La imagen es demasiado grande. Redúcela o recorta la reserva.');
  if(signal?.aborted)throw new Error('Lectura cancelada.');
  const scale=Math.min(1,OCR_LIMITS.side/Math.max(w,h));canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
  const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('No se pudo preparar la imagen.')),'image/png'));
  ocr=createReservationOCR({signal,onProgress});const result=await ocr.recognize(new Uint8Array(await blob.arrayBuffer()));
  if(!result.text)throw new Error('No se ha reconocido texto. Prueba con mejor iluminación o un documento más nítido.');
  return result;
 }finally{await ocr?.close();image?.close?.();if(objectURL)URL.revokeObjectURL(objectURL);if(canvas){canvas.width=1;canvas.height=1}}
}

// Render only an individual scanned PDF page to a bounded local canvas.
export async function recognizeScannedPage(page,ocr,{signal}={}){
 if(signal?.aborted)throw new Error('Lectura cancelada.');
 const original=page.getViewport({scale:1});
 const scale=Math.min(3,OCR_LIMITS.side/Math.max(original.width,original.height));
 const viewport=page.getViewport({scale});
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.ceil(viewport.width));canvas.height=Math.max(1,Math.ceil(viewport.height));
 let task;const abort=()=>task?.cancel();signal?.addEventListener('abort',abort,{once:true});
 try{const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);task=page.render({canvas,canvasContext:ctx,viewport,background:'rgb(255,255,255)'});await task.promise;
 if(signal?.aborted)throw new Error('Lectura cancelada.');
 const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('No se pudo preparar la página.')),'image/png'));
 return await ocr.recognize(new Uint8Array(await blob.arrayBuffer()));
 }finally{signal?.removeEventListener('abort',abort);canvas.width=1;canvas.height=1}
}
