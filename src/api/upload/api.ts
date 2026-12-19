import axiosInstance from "@/src/service/axios";

export interface FileUploadResult {
  count: number;
  urls: string[];
}

export const fileUpload = async (
  files: File | File[],
): Promise<FileUploadResult> => {
  const filesArray = Array.isArray(files) ? files : [files];
  const formData = new FormData();

  filesArray.forEach((file) => {
    formData.append("file", file);
  });

  const response = await axiosInstance.post("/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    timeout: 60000, // Extend timeout to 60 seconds (60000 ms) for image / file uploads
  });

  return response.data;
};
