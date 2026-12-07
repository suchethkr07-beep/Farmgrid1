export const sendSuccess = (res, { statusCode = 200, message, data = null }) => {
  const payload = { success: true };

  if (message) {
    payload.message = message;
  }

  if (data !== null) {
    payload.data = data;
  }

  return res.status(statusCode).json(payload);
};
