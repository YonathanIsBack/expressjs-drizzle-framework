import { StatusCodes } from "http-status-codes";
import BaseException from "./BaseException";

export default class EntityNotFoundException extends BaseException {
    constructor(entityName: string) {
        super(StatusCodes.NOT_FOUND, `${entityName} not found`);
    }
}