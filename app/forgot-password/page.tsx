"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const ForgotPasswordSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email" }),
});

type ForgotPasswordData = z.infer<typeof ForgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordData>({ resolver: zodResolver(ForgotPasswordSchema) });

  const onSubmit = async (data: ForgotPasswordData) => {
    setMessage(null);
    setError(null);

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(data.email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setMessage("If that email belongs to an admin account, a password reset link has been sent.");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm border border-gray-100">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[#1F2050] mb-8">
          <ArrowLeft className="h-4 w-4" />
          Back to login
        </Link>

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1F2050] text-white mb-5">
          <Mail className="h-6 w-6" />
        </div>
        <h1 className="text-3xl font-extrabold text-[#1F2050] tracking-tight">Reset password</h1>
        <p className="text-gray-500 mt-2">
          Enter the admin email address and we will send a secure password reset link.
        </p>

        {message && (
          <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1 mb-2 block">
              Admin email
            </label>
            <Input
              type="email"
              placeholder="name@company.com"
              className="h-14 border-gray-100 bg-gray-50/50 rounded-2xl focus:bg-white focus:ring-4 focus:ring-[#1F2050]/5 focus:border-[#1F2050] text-lg"
              {...register("email")}
            />
            {errors.email?.message && (
              <p className="text-xs text-red-500 mt-1 pl-1 italic">{errors.email.message}</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-14 bg-[#1F2050] hover:bg-[#2a2d7c] text-white rounded-2xl font-bold"
          >
            {isSubmitting ? "Sending reset link..." : "Send reset link"}
          </Button>
        </form>
      </div>
    </div>
  );
}
