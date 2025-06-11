import { CustomRequestHandler } from '../types/express';
export declare class ClientController {
    static create: CustomRequestHandler;
    static findAll: CustomRequestHandler;
    static findById: CustomRequestHandler;
    static update: CustomRequestHandler;
    static delete: CustomRequestHandler;
    static search: CustomRequestHandler;
    static getDetails: CustomRequestHandler;
    static getDetailsByClientNumber: CustomRequestHandler;
}
