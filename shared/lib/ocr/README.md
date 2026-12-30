# OCR in Wayfold
Tesseract.js 7.0.0 and Tesseract.js-core 7.0.0, Apache-2.0. Unmodified browser distribution, baseline LSTM WASM (no SIMD requirement).
Model data: English from Debian tesseract-ocr-eng (tessdata_fast), Spanish from https://github.com/tesseract-ocr/tessdata_fast/blob/main/spa.traineddata (blob 72e901f13ca52cfe34cf239a368b9ed3c0ddaf26). Data compressed losslessly with gzip; Apache-2.0.
Upstream: https://github.com/naptha/tesseract.js, https://github.com/naptha/tesseract.js-core, https://github.com/tesseract-ocr/tessdata_fast.
The JS, WASM and language data are served by Wayfold itself. Documents/images are recognized in a local browser worker; no OCR API or remote upload.
