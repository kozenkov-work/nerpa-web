import { notify } from "@/shared/components/ui/Notification";
import { downloadFile, projectFilename } from "@/shared/downloadFile";

export async function saveProgram(projectName, program) {
  const filename = projectFilename(projectName, "txt");
  const file = new Blob([program], { type: "text/plain;charset=utf-8" });

  try {
    if (typeof window.showSaveFilePicker === "function") {
      const handle = await window.showSaveFilePicker({
        suggestedName: filename,
        types: [{ description: "Текстовый файл", accept: { "text/plain": [".txt"] } }],
      });
      const stream = await handle.createWritable();
      await stream.write(file);
      await stream.close();
      return;
    }

    downloadFile(file, filename);
  } catch (error) {
    if (error.name === "AbortError") return;
    notify({ title: "Не удалось сохранить программу", tone: "error", duration: 5000 });
  }
}
