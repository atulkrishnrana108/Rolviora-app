"use client";
let flush: (() => Promise<boolean>) | null = null;
export function registerPrivateFlush(fn: (() => Promise<boolean>) | null) { flush = fn; }
export function flushPrivateSync() { return flush ? flush() : Promise.resolve(false); }
