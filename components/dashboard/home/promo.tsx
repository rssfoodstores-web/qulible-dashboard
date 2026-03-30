import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";
import Link from "next/link";

const Promo = () => {
    return ( <>
    <div className="flex justify-center gap-6">
        <Button asChild className="bg-orange-400 hover:bg-orange-300">
            <Link href="/promotions"><Pencil /> Manage promotions</Link>
        </Button>
        <Button asChild variant="outline" className="border-orange-400">
            <Link href="/promotions">Review campaigns</Link>
        </Button>
    </div>
    </> );
}
 
export default Promo;
