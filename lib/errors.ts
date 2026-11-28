import { NextResponse } from "next/server";
import { reportError } from "./report-error";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status },
    );
  }

  console.error("Unhandled API error", error);
  void reportError(error, { source: "api" });
  return NextResponse.json(
    { error: { code: "INTERNAL", message: "Что-то пошло не так. Попробуйте ещё раз." } },
    { status: 500 },
  );
}
