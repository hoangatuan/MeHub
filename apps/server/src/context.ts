import { asLocalDate, type ClientContext } from "@mehub/core";
import type { Context } from "hono";

export function clientContextFromRequest(c: Context): ClientContext {
  const localDateHeader = c.req.header("x-mehub-local-date");
  const tzHeader = c.req.header("x-mehub-time-zone") || "UTC";
  let localDate = localDateHeader;
  if (!localDate) {
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: tzHeader,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    localDate = fmt.format(new Date());
  }
  return {
    localDate: asLocalDate(localDate),
    timeZoneId: tzHeader,
    actor: "local",
  };
}
