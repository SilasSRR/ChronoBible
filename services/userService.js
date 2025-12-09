import { apiRequest } from "./api";

export async function uploadAvatar(fileUri) {
  const file = {
    uri: fileUri,
    name: "avatar.jpg",
    type: "image/jpeg",
  };

  const formData = new FormData();
  formData.append("avatar", file);

  return apiRequest("/api/user/upload-avatar", {
    method: "POST",
    headers: {
      "Content-Type": "multipart/form-data",
    },
    body: formData,
  });
}
