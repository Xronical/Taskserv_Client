import { Request } from 'express';
import { Company, User } from '@prisma/client';
import { ParamsDictionary, Query } from 'express-serve-static-core';

export interface RequestWithCompany<
  P = ParamsDictionary,
  ResBody = any,
  ReqBody = any,
  ReqQuery = Query,
> extends Request<P, ResBody, ReqBody, ReqQuery> {
  user: User;
  userId: number;
  company: Company;
  companyId: number;
}
