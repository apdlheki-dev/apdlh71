async function translateChunks(text, lang) {
  let chunks = [];
  let words = text.split(" ");
  let chunk = "";

  for (let word of words) {
    if ((chunk + word).length > 300) {
      chunks.push(chunk);
      chunk = "";
    }
    chunk += word + " ";
  }
  if (chunk) chunks.push(chunk);

  let result = "";

  for (let i = 0; i < chunks.length; i++) {
    document.getElementById("status").innerText =
      `جاري الترجمة... ${Math.floor((i / chunks.length) * 100)}%`;

    try {
      let url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunks[i])}&langpair=auto|${lang}`;

      let res = await fetch(url);
      let data = await res.json();

      if (data?.responseData?.translatedText) {
        result += data.responseData.translatedText + " ";
      }

      await new Promise(r => setTimeout(r, 300));

    } catch (e) {
      console.log("خطأ:", e);
    }
  }

  return result;
}


async function translatePDF() {
  let file = document.getElementById("fileInput").files[0];
  let lang = document.getElementById("language").value;
  let status = document.getElementById("status");

  if (!file) {
    status.innerText = "ارفع ملف PDF";
    return;
  }

  status.innerText = "قراءة PDF...";

  let buffer = await file.arrayBuffer();
  let pdf = await pdfjsLib.getDocument({ data: buffer }).promise;

  let text = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    status.innerText = `قراءة الصفحة ${i}/${pdf.numPages}`;

    let page = await pdf.getPage(i);
    let content = await page.getTextContent();

    text += content.items.map(item => item.str).join(" ") + "\n";
  }

  status.innerText = "جاري الترجمة...";

  let translated = await translateChunks(text, lang);

  status.innerText = "إنشاء PDF...";

  const { jsPDF } = window.jspdf;
  let doc = new jsPDF();

  doc.setFontSize(12);

  let lines = doc.splitTextToSize(translated, 180);

  let y = 10;

  for (let line of lines) {
    if (y > 280) {
      doc.addPage();
      y = 10;
    }

    doc.text(line, 10, y);
    y += 7;
  }

  let blob = doc.output("blob");
  let url = URL.createObjectURL(blob);

  let download = document.getElementById("download");
  download.href = url;
  download.download = "translated.pdf";
  download.style.display = "block";

  status.innerText = "تم الترجمة بنجاح ✅";
}