"use client";
import { createContext, useContext } from "react";
export const AccountAccess = createContext<boolean | null>(null);
export const useAccountAccess = () => useContext(AccountAccess);
