import yauzl from "yauzl";
import { SaxesParser } from "saxes";
export function documentText(buffer) {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (error, zip) => {
      if (error) return reject(error);
      const fail = () => {
        zip.close();
        reject(Error("Invalid DOCX"));
      };
      if (zip.entryCount > 3000) return fail();
      zip.on("error", fail);
      zip.on("end", fail);
      zip.on("entry", (entry) => {
        if (entry.fileName !== "word/document.xml") return zip.readEntry();
        if (entry.uncompressedSize > 4000000) return fail();
        zip.openReadStream(entry, (err, stream) => {
          if (err) return fail();
          const parser = new SaxesParser({ xmlns: true });
          let text = "",
            word = false;
          parser.on("doctype", () => {
            throw Error();
          });
          parser.on("opentag", (tag) => {
            word = tag.local === "t";
          });
          parser.on("text", (value) => {
            if (word) text += value;
          });
          parser.on("closetag", (tag) => {
            word = false;
            if (tag.local === "p") text += "\n";
          });
          stream.setEncoding("utf8");
          stream.on("error", fail);
          stream.on("data", (chunk) => {
            try {
              parser.write(chunk);
            } catch {
              stream.destroy();
              fail();
            }
          });
          stream.on("end", () => {
            try {
              parser.close();
              zip.close();
              resolve(text);
            } catch {
              fail();
            }
          });
        });
      });
      zip.readEntry();
    });
  });
}
