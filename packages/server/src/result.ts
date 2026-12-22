import type { ErrorCode } from "@aeustosibrevia/inmemory-db-protocol";

export type OkResult<T> = {
  readonly status: "ok";
  readonly value: T;
};

export type ErrResult = {
  readonly status: "err";
  readonly errorCode: ErrorCode;
  readonly errorMessage: string;
};

export type Result<T> = OkResult<T> | ErrResult;

export const ok = <T>(value: T): OkResult<T> => ({ status: "ok", value });

export const err = (errorCode: ErrorCode, errorMessage: string): ErrResult =>
  ({ status: "err", errorCode, errorMessage });
