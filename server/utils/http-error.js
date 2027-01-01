// An error whose message is safe to show to the client.
class HttpError extends Error {
  constructor(status, message, extraDetails) {
    super(message);
    this.status = status;
    this.expose = true;
    this.extraDetails = extraDetails;
  }
}

module.exports = HttpError;
