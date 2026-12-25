
import { ApiError } from "../utils/ApiError.js";

const validate = (validator) => {
  return (req, res, next) => {
    try {
      if (typeof validator !== "function") {
        return next(
          new ApiError(500, "Invalid validation configuration")
        );
      }

      const errors = validator(req);

      if (errors && errors.length > 0) {
        return next(
          new ApiError(
            400,
            "Validation failed",
            errors
          )
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

// Example reusable validation rules
const validateRequiredFields = (fields) => {
  return (req) => {
    const errors = [];

    for (const field of fields) {
      const value = req.body?.[field];

      if (
        value === undefined ||
        value === null ||
        (typeof value === "string" && !value.trim())
      ) {
        errors.push(`${field} is required`);
      }
    }

    return errors;
  };
};

export { validate, validateRequiredFields };
