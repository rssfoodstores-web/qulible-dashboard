"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const ResetPasswordSchema = z.object({
  password: z.string().min(8, { message: "Password must be at least 8 characters" }),
  confirmPassword: z.string().min(8, { message: "Confirm your new password" }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type ResetPasswordData = z.infer<typeof ResetPasswordSchema>;

export default function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordData>({ resolver: zodResolver(ResetPasswordSchema) });

  useEffect(() => {
    const prepareRecoverySession = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");

        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }

        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;

        if (!data.session) {
          setError("This reset link is invalid or expired. Request a new password reset link.");
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not prepare password reset.";
        setError(message);
      } finally {
        setReady(true);
      }
    };

    prepareRecoverySession();
  }, []);

  const onSubmit = async (data: ResetPasswordData) => {
    setError(null);

    const { error: updateError } = await supabase.auth.updateUser({
      password: data.password,
    });

    if (updateError) {
      setError(updateError.message);
      return;
    }

    await supabase.auth.signOut();
    setComplete(true);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm border border-gray-100">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[#1F2050] mb-8">
          <ArrowLeft className="h-4 w-4" />
          Back to login
        </Link>

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1F2050] text-white mb-5">
          {complete ? <CheckCircle2 className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
        </div>

        {complete ? (
          <>
            <h1 className="text-3xl font-extrabold text-[#1F2050] tracking-tight">Password updated</h1>
            <p className="text-gray-500 mt-2">You can now sign in with your new admin password.</p>
            <Link href="/">
              <Button className="mt-8 w-full h-14 bg-[#1F2050] hover:bg-[#2a2d7c] text-white rounded-2xl font-bold">
                Return to login
              </Button>
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-extrabold text-[#1F2050] tracking-tight">Choose new password</h1>
            <p className="text-gray-500 mt-2">Create a new password for the admin dashboard account.</p>

            {error && (
              <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1 mb-2 block">
                  New password
                </label>
                <Input
                  type="password"
                  disabled={!ready || Boolean(error)}
                  className="h-14 border-gray-100 bg-gray-50/50 rounded-2xl focus:bg-white focus:ring-4 focus:ring-[#1F2050]/5 focus:border-[#1F2050] text-lg"
                  {...register("password")}
                />
                {errors.password?.message && (
                  <p className="text-xs text-red-500 mt-1 pl-1 italic">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1 mb-2 block">
                  Confirm password
                </label>
                <Input
                  type="password"
                  disabled={!ready || Boolean(error)}
                  className="h-14 border-gray-100 bg-gray-50/50 rounded-2xl focus:bg-white focus:ring-4 focus:ring-[#1F2050]/5 focus:border-[#1F2050] text-lg"
                  {...register("confirmPassword")}
                />
                {errors.confirmPassword?.message && (
                  <p className="text-xs text-red-500 mt-1 pl-1 italic">{errors.confirmPassword.message}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={!ready || Boolean(error) || isSubmitting}
                className="w-full h-14 bg-[#1F2050] hover:bg-[#2a2d7c] text-white rounded-2xl font-bold"
              >
                {isSubmitting ? "Updating password..." : "Update password"}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
