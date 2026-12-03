import { StatusCodes } from "http-status-codes";
import BaseException from "./BaseException";

export default class FailedLoginException extends BaseException {
    constructor() {
        super(StatusCodes.UNAUTHORIZED, "Username or password not valid")
    }
}