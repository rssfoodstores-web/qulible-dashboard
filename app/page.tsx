"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useState } from "react";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Utensils,
  Bike,
  ArrowRight
} from "lucide-react";

const QuibleLogo = ({ className = "h-12 w-auto" }: { className?: string }) => (
  <svg
    viewBox="0 0 171 146"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path fillRule="evenodd" clipRule="evenodd" d="M75.5232 101.208C76.4578 100.545 81.8062 96.7493 88.3653 94.1295C90.5562 93.2545 106.084 112.919 107.022 114.147C115.9 125.759 122.89 131.286 118.853 133.458C118.072 133.879 96.0552 138.101 91.7802 138.579C56.3704 142.541 28.1686 125.367 15.8657 110.814C-15.8672 73.2752 9.43338 41.3521 11.6344 37.9971C17.1588 29.5763 30.5144 18.9526 32.4756 17.8174C33.0538 17.4826 37.0288 22.9408 43.1438 29.7137C45.3253 32.1298 37.5928 34.7163 29.7981 46.93C15.3712 69.5352 25.2093 98.0802 51.897 112.203C61.5213 117.296 61.9477 116.601 66.2719 118.393C69.9225 119.906 84.5902 122.741 83.3406 118.81C81.6658 113.541 67.4348 107.761 75.523 101.208L75.5232 101.208Z" fill="#F4821F" fillOpacity="0.99" />
    <path fillRule="evenodd" clipRule="evenodd" d="M142.242 144.531C131.816 136.117 115.902 106.089 96.3664 89.4959C95.8096 89.0228 95.5498 88.3117 103.811 83.9826C109.954 80.7636 112.6 80.3128 114.318 80.1458C120.151 79.579 123.166 88.8979 130.343 96.0688C134.451 100.174 137.153 98.8286 141.379 92.2456C156.221 69.1249 145.223 40.5553 123.603 27.4187C101.019 13.6967 79.9493 15.3754 59.2863 22.3981C51.5632 25.0229 51.3032 26.349 50.4314 25.2234C41.3561 13.5058 40.7604 13.8251 40.0805 12.7571C39.538 11.905 52.0876 6.56428 56.1498 5.22571C118.397 -15.2868 181.111 27.8939 169.631 77.2129C166.405 91.07 159.236 99.9239 156.957 103.115C151.739 110.422 147.173 112.387 147.761 115.918C148.684 121.467 169.356 134.071 158.54 139.625C152.487 142.733 146.901 148.209 142.242 144.531Z" fill="#F4821F" fillOpacity="0.99" />
  </svg>
);

const SignInSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

type SignInData = z.infer<typeof SignInSchema>;

const withTimeout = async <T,>(promise: PromiseLike<T>, timeoutMs: number, label: string): Promise<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${label} is taking too long. Check your connection and try again.`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([Promise.resolve(promise), timeout]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
};

export default function Home() {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInData>({ resolver: zodResolver(SignInSchema) });
  const router = useRouter();

  const onSubmit = async (data: SignInData) => {
    setError(null);
    try {
      const { data: authData, error: authError } = await withTimeout(
        supabase.auth.signInWithPassword({
          email: data.email.trim(),
          password: data.password,
        }),
        15000,
        "Login"
      );

      if (authError) {
        console.error("Supabase Auth Error:", authError);
        throw authError;
      }

      const { data: profile, error: profileError } = await withTimeout(
        supabase
          .from("profiles")
          .select("role")
          .eq("id", authData.user.id)
          .single(),
        10000,
        "Admin profile check"
      );

      if (profileError) throw profileError;

      if (profile.role !== "admin" && profile.role !== "subadmin") {
        await supabase.auth.signOut();
        throw new Error("Access denied. Admin or approved subadmin only.");
      }

      router.push("/dashboard");
    } catch (err: unknown) {
      const baseMessage = err instanceof Error ? err.message : "Invalid login credentials";
      const message = baseMessage === "Invalid login credentials"
        ? "Invalid login credentials. Use the admin email/password, continue with Google, or reset the password."
        : baseMessage;
      setError(message);
      console.error("Login error:", err);
    }
  };

  const handleGoogleSignIn = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    if (error) {
      setError(error.message);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F8FAFC]">
      {/* Left Column: Login Form */}
      <div className="flex items-center justify-center p-8 lg:p-12 relative overflow-hidden bg-white">
        {/* Subtle background decoration */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#F27C22] to-[#1F2050]" />

        <div className="w-full max-w-md space-y-8 relative z-10 transition-all duration-500 ease-out animate-in fade-in slide-in-from-bottom-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3 mb-6">
              <QuibleLogo className="h-10 w-auto transform -rotate-3" />
              <span className="text-2xl font-bold tracking-tight text-[#1F2050]">Dashboard</span>
            </div>
            <h1 className="text-4xl font-extrabold text-[#1F2050] tracking-tight">
              Welcome back
            </h1>
            <p className="text-gray-500 text-lg">
              Enter your credentials to access the management portal.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-md animate-in fade-in zoom-in-95 duration-300">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 bg-red-500 rounded-full animate-pulse" />
                <p className="text-red-700 font-medium text-sm">{error}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-4">
              <div className="relative group">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1 mb-2 block group-focus-within:text-[#F27C22] transition-colors">
                  Identity / Email
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@company.com"
                  className="h-14 border-gray-100 bg-gray-50/50 rounded-2xl focus:bg-white focus:ring-4 focus:ring-[#1F2050]/5 focus:border-[#1F2050] text-lg transition-all duration-300 placeholder:text-gray-300"
                  {...register("email")}
                />
                {errors.email?.message && (
                  <p className="text-xs text-red-500 mt-1 pl-1 italic">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="relative group">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1 mb-2 block group-focus-within:text-[#F27C22] transition-colors">
                  Secret / Password
                </label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="h-14 border-gray-100 bg-gray-50/50 rounded-2xl focus:bg-white focus:ring-4 focus:ring-[#1F2050]/5 focus:border-[#1F2050] text-lg transition-all duration-300 placeholder:text-gray-300"
                  {...register("password")}
                />
                {errors.password?.message && (
                  <p className="text-xs text-red-500 mt-1 pl-1 italic">
                    {errors.password.message}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between py-2">
              <div className="flex items-center space-x-2.5">
                <Checkbox
                  id="remember"
                  className="w-5 h-5 rounded-md border-gray-200 data-[state=checked]:bg-[#1F2050] data-[state=checked]:border-[#1F2050] transition-all"
                />
                <label
                  htmlFor="remember"
                  className="text-sm font-medium text-gray-600 cursor-pointer select-none"
                >
                  Stay signed in
                </label>
              </div>
              <Link
                href="/forgot-password"
                className="text-sm font-semibold text-[#F27C22] hover:text-[#d96815] transition-colors"
              >
                Forgot password?
              </Link>

            </div>

            <Button
              type="submit"
              className="w-full h-14 bg-[#1F2050] hover:bg-[#151936] text-white rounded-2xl text-lg font-bold shadow-xl shadow-[#1F2050]/10 transform transition-all hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-70 disabled:pointer-events-none group"
              disabled={isSubmitting}
            >
              <span className="flex items-center justify-center gap-2">
                {isSubmitting ? (
                  <>
                    <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In to Portal
                    <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </span>
            </Button>
          </form>

          <div className="relative flex items-center gap-4 py-4">
            <div className="h-px w-full bg-gray-100"></div>
            <span className="text-xs font-bold text-gray-300 uppercase tracking-widest whitespace-nowrap">Integrated Auth</span>
            <div className="h-px w-full bg-gray-100"></div>
          </div>

          <Button
            variant="outline"
            type="button"
            className="w-full h-14 border-gray-100 hover:border-gray-200 hover:bg-gray-50 text-gray-700 rounded-2xl flex items-center justify-center gap-3 transition-all duration-300"
            onClick={handleGoogleSignIn}
          >
            <div className="h-6 w-6">
              <svg viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
            </div>
            <span className="font-semibold text-gray-600">Continue with Google Account</span>
          </Button>

          <p className="text-center text-sm text-gray-400">
            Internal Secure System. By signing in, you agree to our{" "}
            <Link href="#" className="underline hover:text-gray-600">Usage Policies</Link>.
          </p>
        </div>
      </div>

      {/* Right Column: Dynamic Branding Component */}
      <div className="hidden lg:flex flex-col relative bg-[#1F2050] overflow-hidden">
        {/* Animated Background Gradients */}
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-blue-600/10 rounded-full blur-[120px] -mr-96 -mt-96 animate-pulse" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[#F27C22]/10 rounded-full blur-[100px] -ml-64 -mb-64" />

        {/* Grid Pattern Overlay */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>

        <div className="flex-1 flex flex-col justify-center px-16 relative z-10">
          <div className="space-y-4 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F27C22]/10 border border-[#F27C22]/20 text-[#F27C22] text-xs font-bold tracking-widest uppercase mb-4">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F27C22]"></span>
              Enterprise Management
            </div>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center shadow-2xl shadow-orange-500/20">
                <QuibleLogo className="h-14 w-auto" />
              </div>
              <h2 className="text-6xl font-black text-white leading-none tracking-tighter">
                <span className="text-[#F27C22]">UIBLE</span> Logistics
              </h2>
            </div>
            <p className="text-xl text-blue-100/60 leading-relaxed font-medium">
              Unified control center for restaurant operations, rider logistics, and financial oversight.
            </p>
          </div>

          {/* Visual Showcase: Floating items */}
          <div className="mt-16 grid grid-cols-2 gap-6 relative">
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-[2rem] hover:bg-white/[0.08] transition-all transform hover:scale-105 hover:-rotate-1 duration-500 group">
              <div className="h-12 w-12 bg-white/10 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-[#F27C22]/20 transition-colors">
                <Utensils className="h-6 w-6 text-white group-hover:text-[#F27C22] transition-colors" />
              </div>
              <h3 className="text-white font-bold text-lg">Smart Vendors</h3>
              <p className="text-white/40 text-sm mt-1">Real-time restaurant monitoring and approvals.</p>
            </div>

            <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-[2rem] hover:bg-white/[0.08] transition-all transform hover:scale-105 hover:rotate-1 duration-500 mt-8 group">
              <div className="h-12 w-12 bg-white/10 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-[#F27C22]/20 transition-colors">
                <Bike className="h-6 w-6 text-white group-hover:text-[#F27C22] transition-colors" />
              </div>
              <h3 className="text-white font-bold text-lg">Rider Control</h3>
              <p className="text-white/40 text-sm mt-1">Efficient logistics and delivery network tracking.</p>
            </div>
          </div>
        </div>

        {/* Footer info in Branding area */}
        <div className="p-16 border-t border-white/5 flex items-center justify-between mt-auto backdrop-blur-sm bg-white/[0.02]">
          <div className="flex items-center gap-4 group cursor-help transition-all duration-300">
            <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.1)] group-hover:shadow-[0_0_30px_rgba(16,185,129,0.2)] transition-shadow">
              <div className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
            </div>
            <div>
              <p className="text-white font-bold text-sm tracking-wide">System Operational</p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="h-1 w-1 rounded-full bg-emerald-400/50"></span>
                <p className="text-emerald-400/60 text-xs font-semibold uppercase tracking-wider">Network Synced</p>
              </div>
            </div>
          </div>
          <div className="text-right hidden sm:block opacity-60 hover:opacity-100 transition-opacity">
            <p className="text-white font-bold text-sm tracking-wide">Enterprise Edition</p>
            <p className="text-white/40 text-xs font-medium mt-1 font-mono">v2.4.0 (Stable)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
