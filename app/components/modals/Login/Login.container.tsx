"use client";

/**
 * Figma: Overlay / Modal / Login (22078:587823)
 * Sent 25032:48263, link expired 25032:48370, invalid email 25032:48477
 */

import { memo, useRef } from "react";
import { useCreateModalA11y } from "../Create/useCreateModalA11y";
import { LoginBackLinkContext } from "./LoginBackLink";
import { LoginView } from "./Login.view";
import type { LoginProps } from "./Login.types";

const LoginContainer = memo<LoginProps>((props) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useCreateModalA11y(props.isOpen, props.onClose, dialogRef);

  return (
    <LoginBackLinkContext.Provider value={props.belowCard}>
      <LoginView {...props} dialogRef={dialogRef} overlayRef={overlayRef} />
    </LoginBackLinkContext.Provider>
  );
});

LoginContainer.displayName = "Login";

export default LoginContainer;
