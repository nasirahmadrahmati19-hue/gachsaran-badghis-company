"use client";

import { useTheme } from "next-themes";
import { Moon, Sun, Building2, TrendingUp } from "lucide-react";

export default function Home() {
  const { theme, setTheme } = useTheme();

  const currencies = [
    { code: "AFN", name: "افغانی", flag: "🇦🇫" },
    { code: "USD", name: "دلار آمریکا", flag: "🇺🇸" },
    { code: "EUR", name: "یورو", flag: "🇪🇺" },
    { code: "IRR", name: "ریال ایران", flag: "🇮🇷" },
    { code: "PKR", name: "روپیه پاکستان", flag: "🇵🇰" },
  ];

  return (
    <main className="min-h-screen p-8 max-w-5xl mx-auto">
      {/* هدر و دکمه تغییر تم */}
      <header className="flex justify-between items-center mb-12 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-600 rounded-xl">
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">شرکت گچسارات بادغیس</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">سیستم مدیریت صرافی و معاملات</p>
          </div>
        </div>
        
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="p-3 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
        >
          {theme === "dark" ? <Sun className="w-6 h-6 text-yellow-400" /> : <Moon className="w-6 h-6 text-gray-700" />}
        </button>
      </header>

      {/* بخش ارزها */}
      <section>
        <div className="flex items-center gap-3 mb-6">
          <TrendingUp className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">ارزهای پشتیبانی شده</h2>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {currencies.map((currency) => (
            <div 
              key={currency.code}
              className="p-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-400 transition-all cursor-pointer shadow-sm hover:shadow-md"
            >
              <div className="text-3xl mb-3">{currency.flag}</div>
              <div className="font-bold text-lg text-gray-900 dark:text-white">{currency.code}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">{currency.name}</div>
            </div>
          ))}
        </div>
      </section>

      {/* پیام خوش‌آمدگویی */}
      <div className="mt-12 p-6 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl text-white text-center shadow-lg">
        <h3 className="text-2xl font-bold mb-2">🚀 پروژه با موفقیت راه‌اندازی شد!</h3>
        <p className="opacity-90">این یک نسخه اولیه است. به زودی بخش‌های معاملات و مصارف اضافه خواهد شد.</p>
      </div>
    </main>
  );
}
