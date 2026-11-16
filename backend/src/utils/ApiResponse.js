class ApiResponse {
  constructor(statusCode, data, message = 'Success', meta = {}) {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
    this.meta = {
      timestamp: new Date().toISOString(),
      ...meta,
    };
  }

  static success(res, data, message = 'Success', statusCode = 200, meta = {}) {
    const response = new ApiResponse(statusCode, data, message, meta);
    return res.status(statusCode).json(response);
  }

  static created(res, data, message = 'Resource created successfully', meta = {}) {
    const response = new ApiResponse(201, data, message, meta);
    return res.status(201).json(response);
  }
}

module.exports = ApiResponse;
