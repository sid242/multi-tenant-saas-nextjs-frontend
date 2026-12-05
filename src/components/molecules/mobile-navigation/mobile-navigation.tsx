"use client";
import Link from "next/link";
import {Menu} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Sheet,SheetTrigger,SheetContent,SheetHeader,SheetTitle,SheetClose,SheetDescription} from "@/components/ui/sheet";
export function MobileNavigation({items}:{items:{href:string;label:string}[]}){return <Sheet><SheetTrigger asChild><Button variant="outline" size="icon" aria-label="Open navigation" className="md:hidden"><Menu aria-hidden="true"/></Button></SheetTrigger><SheetContent><SheetHeader><SheetTitle>Navigation</SheetTitle><SheetDescription>Explore the platform and access your account.</SheetDescription></SheetHeader><nav aria-label="Mobile navigation" className="grid gap-2 p-6">{items.map(item=><SheetClose key={item.href} asChild><Link className="rounded-xl px-3 py-3 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring" href={item.href}>{item.label}</Link></SheetClose>)}</nav></SheetContent></Sheet>;}
