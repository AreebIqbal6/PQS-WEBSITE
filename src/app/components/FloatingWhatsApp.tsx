"use client";
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import WhatsAppIcon from './ui/WhatsAppIcon';
import { RealLiquidGlassLayer } from './ui/RealLiquidGlass';

export default function FloatingWhatsApp() {
  const [isOpen, setIsOpen] = useState(false);
  const phoneNumber = "923009260495";
  const defaultMessage = "Hello Precision Quality Services, I would like to inquire about your testing and compliance certifications.";

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Mini Chat Card Pop-over */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="relative mb-4 w-80 rounded-2xl bg-transparent border border-transparent p-5 text-white"
          >
            <RealLiquidGlassLayer active={isOpen} liveScroll={true} cornerRadius={18} variant="navbar" blurAmount={0.46} />
            <div className="relative z-10 flex items-center justify-between pb-3 border-b border-white/10 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-montserrat font-bold text-xs uppercase tracking-wider text-pqs-gold">
                  PQS Compliance Desk
                </span>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-white transition-colors cursor-pointer"
                aria-label="Close WhatsApp chat popup"
              >
                <X size={16} />
              </button>
            </div>

            <p className="relative z-10 text-gray-300 font-lato text-xs leading-relaxed mb-4 font-light">
              Connect directly with our technical team for instant quotations, audit inquiries, and testing protocols.
            </p>

            <a
              href={`https://wa.me/${phoneNumber}?text=${encodeURIComponent(defaultMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="relative z-10 flex items-center justify-center gap-2.5 w-full py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white font-montserrat font-bold text-xs tracking-wider transition-all shadow-lg active:scale-95"
            >
              <WhatsAppIcon size={18} className="text-white shrink-0" />
              <span>START WHATSAPP CHAT</span>
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Action Button with Real WhatsApp Icon */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        className="group relative flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] text-white shadow-[0_8px_30px_rgba(37,211,102,0.45)] border-2 border-white/40 hover:border-pqs-gold transition-all cursor-pointer"
        aria-label="Chat on WhatsApp with Precision Quality Services"
      >
        <WhatsAppIcon size={30} className="text-white drop-shadow-xs" />
        <span className="absolute -top-1 -right-1 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pqs-gold opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-pqs-gold border-2 border-white"></span>
        </span>
      </motion.button>
    </div>
  );
}
