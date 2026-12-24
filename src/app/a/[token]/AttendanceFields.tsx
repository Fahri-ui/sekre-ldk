"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import NamePicker from "./NamePicker"

const options = [["H", "Hadir", "✅"], ["I", "Izin", "📝"], ["S", "Sakit", "🤒"], ["A", "Alfa", "✖️"]];

export default function AttendanceFields({ names }: { names: string[] }) {
  const [status, setStatus] = useState("");
  const { pending } = useFormStatus();
  return (
    <>
      <NamePicker names={names} />
    </>
  );
}