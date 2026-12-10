import { exportProgress } from "../domain/progress-transfer.js";

/** @param {import("../domain/progress.js").ProgressData} progress @returns {void} */
export function downloadProgress(progress) {
  const file = new Blob([exportProgress(progress)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "conceptlab-progress.json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
