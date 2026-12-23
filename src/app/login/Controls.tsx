"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import s from "./login.module.css";

export function PasswordField() {
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="block">Password</label>
      <div className={s.password}>
        <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required
          onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))} />
        <button type="button" className={s.toggle} onClick={() => setShow(!show)} aria-pressed={show}>
          {show ? "Sembunyikan" : "Lihat"}
        </button>
      </div>
      <small className="mt-1 block text-xs text-gray-500">password : sekreldk</small>
      {caps && <p className="mt-1 text-xs text-amber-700">Caps Lock aktif.</p>}
    </div>
  );
}

export function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={s.submit}>
      {pending ? <><span className={s.spinner} aria-hidden="true" />Memeriksa…</> : "Masuk"}
    </button>
  );
}