import { Button } from "@/components/ui/button";
import { ArrowRight, Construction } from "lucide-react";
import Link from "next/link";

interface PremiumPlaceholderProps {
    title: string;
    description: string;
}

const PremiumPlaceholder = ({ title, description }: PremiumPlaceholderProps) => {
    return (
        <div className="min-h-[80vh] w-full flex items-center justify-center p-6">
            <div className="bg-white rounded-3xl border border-gray-200 shadow-xl overflow-hidden max-w-lg w-full text-center relative group">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-purple-50 opacity-50" />

                <div className="relative z-10 p-10 flex flex-col items-center">
                    <div className="h-20 w-20 bg-blue-100 rounded-full flex items-center justify-center mb-6 shadow-inner group-hover:scale-110 transition-transform duration-500">
                        <Construction className="h-10 w-10 text-blue-600" />
                    </div>

                    <h1 className="text-2xl font-bold text-[#1F2050] mb-2">{title}</h1>
                    <p className="text-gray-500 mb-8 max-w-sm mx-auto leading-relaxed">
                        {description}
                    </p>

                    <div className="w-full flex justify-center">
                        <Link href="/dashboard">
                            <Button className="bg-[#1F2050] text-white hover:bg-[#2a2b6b] rounded-xl h-12 px-8 text-base shadow-lg shadow-blue-900/10 hover:shadow-blue-900/20 transition-all">
                                Return to Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* Decorative Grid */}
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
            </div>
        </div>
    );
};

export default PremiumPlaceholder;
