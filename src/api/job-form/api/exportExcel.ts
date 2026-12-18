import axiosInstance from "@/src/service/axios";
import { parseDownloadFilename, throwBlobExportError } from "./exportHelpers";

export const ExportJobExcelApi = async (
  id: string,
): Promise<{ blob: Blob; filename: string }> => {
  try {
    const response = await axiosInstance.get<Blob>(`/jobs/${id}/export/excel`, {
      responseType: "blob",
      timeout: 60000,
    });

    const disposition = response.headers?.["content-disposition"] as
      | string
      | undefined;
    const filename = parseDownloadFilename(disposition) || `job-${id}.xlsx`;

    return {
      blob: response.data,
      filename,
    };
  } catch (error) {
    return throwBlobExportError(error, "Failed to export Excel");
  }
};
