"use client";

import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";

export function ContactForm() {
  const locale = useLocale();
  const [source, setSource] = useState<"contact" | "corporate" | "badal">("contact");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source, name, email, phone, message }),
    });
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="space-y-2 rounded-2xl border border-[#1E8449]/30 bg-[#1E8449]/10 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#1E8449]" />
        <h3 className="font-serif text-xl font-bold text-[#1D2D4A]">
          {locale === "en" ? "Message Received" : "Pesan Anda Terkirim"}
        </h3>
        <p className="text-sm text-[#64748B]">
          {locale === "en"
            ? "Our team will reach out via WhatsApp or email shortly."
            : "Tim kami akan segera menghubungi Anda melalui WhatsApp atau email."}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6"
    >
      <div>
        <Label htmlFor="lead-type">{locale === "en" ? "Inquiry Type" : "Jenis Layanan"}</Label>
        <Select
          id="lead-type"
          value={source}
          onChange={(e) => setSource(e.target.value as "contact" | "corporate" | "badal")}
        >
          <option value="contact">
            {locale === "en" ? "General Package Consultation" : "Konsultasi Paket Umum"}
          </option>
          <option value="corporate">
            {locale === "en"
              ? "Corporate / Majelis Taklim Group (10+ Pax)"
              : "Grup Perusahaan / Majelis Taklim (10+ Jamaah)"}
          </option>
          <option value="badal">
            {locale === "en"
              ? "Badal Umrah / Badal Hajj Service"
              : "Layanan Badal Umroh / Badal Haji"}
          </option>
        </Select>
      </div>
      <div>
        <Label htmlFor="c-name">{locale === "en" ? "Full Name" : "Nama Lengkap"}</Label>
        <Input id="c-name" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="c-phone">WhatsApp</Label>
          <Input id="c-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="c-email">Email</Label>
          <Input
            id="c-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="c-msg">{locale === "en" ? "Message" : "Pesan / Pertanyaan"}</Label>
        <Textarea
          id="c-msg"
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>
      <Button type="submit" variant="gold" className="w-full">
        <Send className="h-4 w-4" />
        <span>{locale === "en" ? "Send Inquiry" : "Kirim Pesan"}</span>
      </Button>
    </form>
  );
}
