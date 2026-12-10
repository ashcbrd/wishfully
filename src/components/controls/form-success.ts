"use client";

import { createContext } from "react";

/** Lets a containing workflow finish only after a confirmed successful action. */
export const FormSuccessContext = createContext<(() => void) | null>(null);
