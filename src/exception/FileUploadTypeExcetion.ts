import { StatusCodes } from "http-status-codes";
import BaseException from "./BaseException";

class FileUploadTypeException extends BaseException {
    constructor(types: string[]) {
        super(StatusCodes.BAD_REQUEST, `Failed upload file due to invalid type. Only accept ${types}`);
    }
}

export default FileUploadTypeException;