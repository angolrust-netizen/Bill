
import React, { useState, useEffect, useRef } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Phone, 
  Send, 
  MessageSquare, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Star,
  QrCode,
  MapPin,
  Trophy,
  Image as ImageIcon,
  Upload,
  X,
  Sparkles
} from 'lucide-react';
import { askAssistant, editImage } from './services/geminiService';

// Refined Stylized Illustration of Ruslan Chinakhov (Professional Stance)
const PlayerDrawing = () => (
  <svg viewBox="0 0 800 600" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full opacity-30 scale-110">
    <defs>
      <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#c5a059" />
        <stop offset="100%" stopColor="#8c6e3d" />
      </linearGradient>
    </defs>
    {/* Abstract Table Edge */}
    <path d="M0 520 L800 520" stroke="url(#goldGrad)" strokeWidth="4" opacity="0.4" />
    
    {/* Stylized Player Silhouette - Intense Concentration Pose */}
    <g transform="translate(100, 100)">
      {/* Head/Shoulders leaning low */}
      <path d="M500 250 C 450 200, 350 180, 250 220" stroke="url(#goldGrad)" strokeWidth="3" fill="none" />
      <path d="M480 240 C 430 190, 380 170, 340 180" stroke="white" strokeWidth="1" opacity="0.5" fill="none" />
      
      {/* Intense Eye Area Highlight */}
      <circle cx="340" cy="210" r="1.5" fill="#c5a059" />
      <path d="M330 205 Q 340 200, 350 205" stroke="#c5a059" strokeWidth="0.5" />

      {/* Arm leaning on table */}
      <path d="M250 220 L150 420 L300 420" stroke="url(#goldGrad)" strokeWidth="2" fill="none" opacity="0.6" />
      
      {/* The Cue - Cutting across with speed lines */}
      <path d="M50 450 L700 280" stroke="white" strokeWidth="2" />
      <path d="M680 285 L710 278" stroke="url(#goldGrad)" strokeWidth="6" />
      
      {/* Motion/Focus lines */}
      <path d="M600 250 L650 240" stroke="white" strokeWidth="0.5" opacity="0.3" />
      <path d="M590 270 L640 260" stroke="white" strokeWidth="0.5" opacity="0.3" />
    </g>
  </svg>
);

// High-end 8-Ball Drawing
const EightBallDrawing = () => (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-2xl">
    <defs>
      <radialGradient id="ballGrad" cx="35%" cy="30%" r="70%" fx="35%" fy="30%">
        <stop offset="0%" stopColor="#444" />
        <stop offset="40%" stopColor="#111" />
        <stop offset="100%" stopColor="black" />
      </radialGradient>
      <radialGradient id="reflection" cx="30%" cy="25%" r="30%">
        <stop offset="0%" stopColor="white" stopOpacity="0.4" />
        <stop offset="100%" stopColor="white" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Shadow */}
    <ellipse cx="100" cy="185" rx="70" ry="15" fill="black" opacity="0.4" />
    {/* Sphere */}
    <circle cx="100" cy="100" r="90" fill="url(#ballGrad)" stroke="#333" strokeWidth="1" />
    {/* Reflection Highlight */}
    <circle cx="80" cy="70" r="40" fill="url(#reflection)" />
    {/* The White Circle with 8 */}
    <circle cx="100" cy="85" r="38" fill="white" />
    <text x="100" y="105" fontFamily="Playfair Display, serif" fontSize="42" fontWeight="900" fill="black" textAnchor="middle">8</text>
  </svg>
);

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(0);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'ai', text: string, imageUrl?: string }[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isProgrammaticScroll = useRef(false);
  const scrollTimeout = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleNext = () => {
    if (currentPage < 7) scrollToPage(currentPage + 1);
  };

  const handlePrev = () => {
    if (currentPage > 0) scrollToPage(currentPage - 1);
  };

  const scrollToPage = (pageIndex: number) => {
    if (scrollContainerRef.current) {
      isProgrammaticScroll.current = true;
      scrollContainerRef.current.scrollTo({
        left: pageIndex * scrollContainerRef.current.clientWidth,
        behavior: 'smooth'
      });
      setCurrentPage(pageIndex);
      if (scrollTimeout.current) window.clearTimeout(scrollTimeout.current);
      scrollTimeout.current = window.setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 600);
    }
  };

  const handleScroll = () => {
    if (isProgrammaticScroll.current || !scrollContainerRef.current) return;
    const { scrollLeft, clientWidth } = scrollContainerRef.current;
    const newPage = Math.round(scrollLeft / clientWidth);
    if (newPage !== currentPage) setCurrentPage(newPage);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() && !selectedFile) return;
    
    const userMsg = chatInput;
    const currentImageUrl = previewUrl;
    
    setChatHistory(prev => [...prev, { role: 'user', text: userMsg, imageUrl: currentImageUrl || undefined }]);
    setChatInput('');
    setSelectedFile(null);
    setPreviewUrl(null);
    setIsTyping(true);

    let responseText = '';
    let responseImageUrl = undefined;

    try {
      if (currentImageUrl) {
        // Handle Image Editing
        const base64 = await fileToBase64(selectedFile!);
        const result = await editImage(userMsg || "Refine this image", base64);
        responseText = result.text || "Ваше изображение обработано искусственным интеллектом.";
        responseImageUrl = result.imageUrl;
      } else {
        // Standard Chat
        responseText = await askAssistant(userMsg) || 'No response';
      }
    } catch (error) {
      responseText = "Произошла ошибка при обработке запроса.";
    }

    setIsTyping(false);
    setChatHistory(prev => [...prev, { role: 'ai', text: responseText, imageUrl: responseImageUrl }]);
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = error => reject(error);
    });
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center overflow-hidden">
      {/* Header Overlay */}
      <header className="fixed top-0 left-0 right-0 z-50 p-6 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex items-center space-x-2">
            <Trophy className="text-[#c5a059] w-6 h-6" />
            <span className="text-xs uppercase tracking-[0.3em] font-light text-white/60">Beyond the Ball</span>
        </div>
        <div className="hidden md:flex space-x-8 text-[10px] uppercase tracking-widest text-white/40">
            <button onClick={() => scrollToPage(0)} className={currentPage === 0 ? 'text-[#c5a059]' : ''}>Обложка</button>
            <button onClick={() => scrollToPage(3)} className={currentPage >= 3 && currentPage <= 4 ? 'text-[#c5a059]' : ''}>Сценарии</button>
            <button onClick={() => scrollToPage(7)} className={currentPage === 7 ? 'text-[#c5a059]' : ''}>Бронь</button>
        </div>
      </header>

      {/* Main Booklet Viewer */}
      <div className="flex-1 w-full flex items-center justify-center relative px-4 md:px-0 mt-20 mb-10">
        <div 
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="w-full max-w-[1000px] h-[75vh] md:h-[800px] flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar"
        >
          {/* Page 1: Cover */}
          <section className="min-w-full h-full snap-start flex items-center justify-center bg-[#0d0d0d] relative overflow-hidden page-shadow border border-white/5">
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <PlayerDrawing />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-transparent"></div>
            </div>
            <div className="relative text-center px-6 z-10">
              <h2 className="text-[12px] md:text-[14px] uppercase tracking-[0.6em] text-[#c5a059] mb-4">EXCLUSIVE EXPERIENCE</h2>
              <h1 className="text-5xl md:text-8xl font-black text-white mb-4 uppercase leading-[0.9] tracking-tighter">BEYOND THE BALL</h1>
              <p className="text-sm md:text-lg uppercase tracking-[0.4em] text-[#c5a059] mb-8 font-light">VIP Private Session с Русланом Чинаховым</p>
              <div className="h-[1px] w-32 bg-[#c5a059] mx-auto mb-10 opacity-60"></div>
              <p className="text-2xl md:text-3xl font-serif italic text-white/90 max-w-lg mx-auto leading-relaxed">Подарок, который навсегда меняет восприятие игры</p>
              
              <div className="mt-20 flex flex-col items-center animate-bounce text-white/20">
                <p className="text-[8px] uppercase tracking-[0.4em] mb-2">Начните погружение</p>
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          </section>

          {/* Page 2: 8-Ball Refinement */}
          <section className="min-w-full h-full snap-start flex items-center justify-center bg-[#0f0f0f] border-x border-white/5 relative overflow-hidden">
             <div className="absolute left-[50%] top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-20 pointer-events-none scale-[1.8] w-[400px] h-[400px]">
                <EightBallDrawing />
             </div>
             <div className="max-w-xl text-center px-10 relative z-10">
                <h2 className="text-4xl md:text-6xl font-serif mb-12">Философия уровня</h2>
                <p className="text-lg md:text-2xl font-light leading-relaxed mb-10 italic text-white/90">
                  Это встреча, где <span className="text-[#c5a059] font-semibold">Руслан Чинахов</span> ставит базу удара, которую другие ищут годами.
                </p>
                <p className="text-base md:text-xl font-light leading-relaxed mb-12 text-white/60">
                  Камерно. Достойно. Без лишних слов. Только вы, чемпион и безупречное сукно.
                </p>
                <div className="p-6 border border-[#c5a059]/30 inline-block">
                  <p className="text-xl md:text-2xl font-black uppercase tracking-widest text-white">
                    Вы дарите не вещь. <span className="gold-gradient">Вы дарите мастерство.</span>
                  </p>
                </div>
             </div>
          </section>

          {/* Page 3: Benefits */}
          <section className="min-w-full h-full snap-start flex items-center justify-center bg-[#0d0d0d] px-6 md:px-20">
             <div className="max-w-2xl w-full">
                <h2 className="text-3xl md:text-4xl font-serif mb-12 border-b border-[#c5a059]/30 pb-4">Привилегии сессии</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {[
                    { icon: <ShieldCheck />, text: "Приватный формат 1 на 1: полное внимание чемпиона" },
                    { icon: <CheckCircle2 />, text: "Техника «Золотого удара»: ставим базу за 90 минут" },
                    { icon: <Star />, text: "Атмосфера элитарного клуба: эстетика и комфорт" },
                    { icon: <MessageSquare />, text: "Инсайды мирового пула: разговор о стратегии и психологии" },
                    { icon: <Clock />, text: "Индивидуальный план развития после встречи" },
                    { icon: <MapPin />, text: "Локация по вашему выбору: Москва или ваш офис/дом" }
                  ].map((item, i) => (
                    <div key={i} className="flex items-start space-x-4 group">
                      <div className="text-[#c5a059] mt-1 shrink-0 group-hover:scale-125 transition-transform">{item.icon}</div>
                      <p className="text-sm md:text-base font-light text-white/70 leading-relaxed group-hover:text-white transition-colors">{item.text}</p>
                    </div>
                  ))}
                </div>
             </div>
          </section>

          {/* Page 4-5: Scenarios */}
          <section className="min-w-full h-full snap-start flex items-center justify-center bg-[#0a0a0a] px-6">
             <div className="max-w-6xl w-full">
                <h2 className="text-3xl md:text-4xl font-serif text-center mb-16">Сценарии погружения</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="bg-[#111] p-10 border border-white/5 hover:border-[#c5a059]/50 transition-all group relative">
                    <span className="text-[12px] font-bold text-[#c5a059] mb-6 block">01 / GIFT</span>
                    <h3 className="text-2xl font-bold mb-6 uppercase tracking-tighter">На вашей территории</h3>
                    <p className="text-sm leading-relaxed text-white/50 mb-10">
                      Руслан приезжает к вам. Сессия на домашнем или офисном столе. Максимальный комфорт для получателя.
                    </p>
                    <div className="h-[2px] w-0 bg-[#c5a059] group-hover:w-full transition-all duration-700"></div>
                  </div>
                  <div className="bg-[#1a1a1a] p-10 border-2 border-[#c5a059] relative transform md:scale-110 shadow-2xl z-20">
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#c5a059] text-black text-[10px] font-bold px-4 py-1 uppercase tracking-widest">Recommended</div>
                    <span className="text-[12px] font-bold text-[#c5a059] mb-6 block">02 / SALON</span>
                    <h3 className="text-2xl font-bold mb-6 uppercase tracking-tighter">Светский раут</h3>
                    <p className="text-sm leading-relaxed text-white/80 mb-10">
                      Формат для компании. Руслан проводит мастер-класс для вас и ваших гостей. Статусное событие вечера.
                    </p>
                  </div>
                  <div className="bg-[#111] p-10 border border-white/5 hover:border-[#c5a059]/50 transition-all group">
                    <span className="text-[12px] font-bold text-[#c5a059] mb-6 block">03 / ROOM</span>
                    <h3 className="text-2xl font-bold mb-6 uppercase tracking-tighter">Private Club</h3>
                    <p className="text-sm leading-relaxed text-white/50 mb-10">
                      Встреча в закрытой комнате элитного бильярдного клуба Москвы. Полное погружение в эстетику игры.
                    </p>
                    <div className="h-[2px] w-0 bg-[#c5a059] group-hover:w-full transition-all duration-700"></div>
                  </div>
                </div>
             </div>
          </section>

          {/* Page 6: The 90 Min Roadmap */}
          <section className="min-w-full h-full snap-start flex items-center justify-center bg-[#0f0f0f] px-6">
            <div className="max-w-lg w-full">
              <h2 className="text-3xl font-serif mb-16 text-center">Тайминг мастерства</h2>
              <div className="space-y-4 relative">
                <div className="absolute left-10 top-2 bottom-2 w-[1px] bg-[#c5a059]/20"></div>
                {[
                  { time: "0-10", label: "Настройка", desc: "Диагностика вашей техники и постановка задач." },
                  { time: "10-30", label: "Фундамент", desc: "Корректировка стойки и хватки по стандартам чемпионов." },
                  { time: "30-60", label: "Геометрия", desc: "Отработка сложных винтов и выходов." },
                  { time: "60-85", label: "Фрейм", desc: "Игра с Русланом с персональной форой. Азарт высшей пробы." },
                  { time: "85-90", label: "Вердикт", desc: "Рекомендации по дальнейшему росту и фотосет." }
                ].map((step, i) => (
                  <div key={i} className="flex items-center space-x-12 pb-10 group">
                    <div className="w-20 text-right">
                      <span className="text-xl font-bold text-[#c5a059] font-mono group-hover:scale-110 inline-block transition-transform">{step.time}</span>
                      <span className="text-[8px] block uppercase opacity-30 tracking-widest mt-1">минут</span>
                    </div>
                    <div className="relative">
                       <div className="absolute -left-[53px] top-2 w-3 h-3 rounded-full bg-[#c5a059] border-4 border-black group-hover:scale-150 transition-transform shadow-[0_0_10px_#c5a059]"></div>
                       <h4 className="text-sm font-bold uppercase tracking-[0.2em] mb-1">{step.label}</h4>
                       <p className="text-xs text-white/50 font-light leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Page 7: Quality Assurance */}
          <section className="min-w-full h-full snap-start flex items-center justify-center bg-[#0d0d0d] px-6 md:px-20">
             <div className="max-w-3xl w-full">
                <h2 className="text-3xl md:text-4xl font-serif mb-16 text-center">Безупречность в деталях</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
                  <div className="p-6 bg-white/5 rounded-lg border border-white/5">
                    <h4 className="text-[#c5a059] text-xs uppercase font-bold mb-4 tracking-widest">Этикет</h4>
                    <p className="text-xs font-light text-white/60 leading-relaxed italic">Руслан — профессионал не только в игре, но и в общении. Встреча пройдет максимально уважительно и комфортно для вас.</p>
                  </div>
                  <div className="p-6 bg-white/5 rounded-lg border border-white/5">
                    <h4 className="text-[#c5a059] text-xs uppercase font-bold mb-4 tracking-widest">Конфиденциальность</h4>
                    <p className="text-xs font-light text-white/60 leading-relaxed italic">Мы ценим ваше право на частную жизнь. Информация о встрече остается строго между нами по вашему желанию.</p>
                  </div>
                </div>

                <div className="bg-[#1a1a1a] p-8 border-l-2 border-[#c5a059] flex items-center justify-between">
                   <div>
                     <h5 className="text-[12px] uppercase tracking-[0.3em] font-bold mb-4">Технический контроль</h5>
                     <div className="flex space-x-6 text-[10px] text-white/40 uppercase tracking-tighter">
                        <span className="flex items-center"><CheckCircle2 className="w-3 h-3 mr-2 text-[#c5a059]"/> Сукно</span>
                        <span className="flex items-center"><CheckCircle2 className="w-3 h-3 mr-2 text-[#c5a059]"/> Освещение</span>
                        <span className="flex items-center"><CheckCircle2 className="w-3 h-3 mr-2 text-[#c5a059]"/> Инвентарь</span>
                     </div>
                   </div>
                   <Trophy className="w-12 h-12 text-white/5" />
                </div>
             </div>
          </section>

          {/* Page 8: Booking */}
          <section className="min-w-full h-full snap-start flex items-center justify-center bg-[#0a0a0a] px-6 relative">
            <div className="max-w-lg w-full text-center">
              <h2 className="text-5xl md:text-6xl font-serif mb-16">Бронирование</h2>
              
              <div className="grid grid-cols-1 gap-6 mb-16">
                <div className="flex items-center justify-center space-x-4 group cursor-pointer p-4 border border-white/5 hover:border-[#c5a059] transition-all">
                  <Phone className="w-5 h-5 text-[#c5a059]" />
                  <span className="text-xl font-light tracking-widest">+7 (900) 000-00-00</span>
                </div>
                <div className="flex items-center justify-center space-x-4 group cursor-pointer p-4 border border-white/5 hover:border-[#c5a059] transition-all">
                  <Send className="w-5 h-5 text-[#c5a059]" />
                  <span className="text-xl font-light tracking-widest">@beyond_the_ball</span>
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-36 h-36 bg-white p-3 mb-6 relative group overflow-hidden">
                  <QrCode className="w-full h-full text-black" />
                  <div className="absolute inset-0 bg-[#c5a059]/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                </div>
                <p className="text-[10px] uppercase tracking-[0.4em] text-white/30">Мгновенная связь в Telegram</p>
              </div>

              <div className="absolute bottom-10 left-0 right-0 text-[10px] uppercase tracking-[0.5em] text-[#c5a059] opacity-60">
                Beyond the Ball — Искусство побеждать красиво
              </div>
            </div>
          </section>
        </div>

        {/* Desktop Controls */}
        <button onClick={handlePrev} disabled={currentPage === 0} className="hidden md:block absolute -left-20 top-1/2 -translate-y-1/2 p-6 text-white/10 hover:text-[#c5a059] disabled:opacity-0 transition-all"><ChevronLeft className="w-16 h-16" /></button>
        <button onClick={handleNext} disabled={currentPage === 7} className="hidden md:block absolute -right-20 top-1/2 -translate-y-1/2 p-6 text-white/10 hover:text-[#c5a059] disabled:opacity-0 transition-all"><ChevronRight className="w-16 h-16" /></button>
      </div>

      {/* Pagination dots */}
      <div className="flex space-x-4 mb-10">
        {[...Array(8)].map((_, i) => (
          <button key={i} onClick={() => scrollToPage(i)} className={`w-1.5 h-1.5 rounded-full transition-all duration-500 ${currentPage === i ? 'bg-[#c5a059] w-12 shadow-[0_0_20px_#c5a059]' : 'bg-white/10 hover:bg-white/30'}`} />
        ))}
      </div>

      {/* VIP Concierge Widget */}
      <div className="fixed bottom-8 right-8 z-50">
        {!isChatOpen ? (
          <button 
            onClick={() => setIsChatOpen(true)}
            className="bg-black border border-[#c5a059] text-[#c5a059] p-4 rounded-full shadow-2xl hover:scale-110 transition-transform flex items-center space-x-3 group"
          >
            <div className="relative">
              <MessageSquare className="w-6 h-6" />
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-[#c5a059] rounded-full animate-ping"></div>
            </div>
            <span className="font-bold text-[10px] uppercase tracking-[0.3em] hidden md:inline">VIP Concierge & Studio</span>
          </button>
        ) : (
          <div className="bg-[#0d0d0d] border border-[#c5a059]/30 w-[350px] md:w-[450px] h-[600px] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 fade-in duration-300">
            <div className="p-5 bg-black border-b border-[#c5a059]/20 flex justify-between items-center">
              <div className="flex items-center space-x-3">
                <Sparkles className="text-[#c5a059] w-4 h-4" />
                <span className="font-bold uppercase text-[11px] tracking-[0.3em] text-[#c5a059]">Beyond Studio</span>
              </div>
              <button onClick={() => setIsChatOpen(false)} className="text-white/40 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm no-scrollbar bg-[radial-gradient(circle_at_top_right,#1a1a1a,transparent)]">
              <div className="bg-[#c5a059]/10 p-4 rounded-2xl text-white/70 border border-[#c5a059]/20 text-[13px] leading-relaxed">
                Здравствуйте. Я ваш персональный помощник и арт-студия. <br/><br/>
                Здесь вы можете задать вопросы о сессиях с <b>Русланом Чинаховым</b> или загрузить фото бильярдной комнаты для AI-обработки. 
              </div>
              
              {chatHistory.map((chat, i) => (
                <div key={i} className={`flex flex-col ${chat.role === 'user' ? 'items-end' : 'items-start'}`}>
                  {chat.imageUrl && (
                    <div className="mb-2 max-w-[80%] rounded-2xl overflow-hidden border border-white/10 shadow-lg">
                      <img src={chat.imageUrl} alt="Uploaded preview" className="w-full h-auto" />
                    </div>
                  )}
                  {chat.text && (
                    <div className={`max-w-[85%] p-4 rounded-2xl ${chat.role === 'user' ? 'bg-[#c5a059] text-black font-medium shadow-[0_4px_15px_rgba(197,160,89,0.3)]' : 'bg-white/5 text-white/80 border border-white/5'}`}>
                      {chat.text}
                    </div>
                  )}
                </div>
              ))}
              
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white/5 p-4 rounded-2xl text-white/30 animate-pulse flex items-center space-x-2">
                    <div className="w-1.5 h-1.5 bg-[#c5a059] rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-[#c5a059] rounded-full animate-bounce [animation-delay:0.2s]"></div>
                    <div className="w-1.5 h-1.5 bg-[#c5a059] rounded-full animate-bounce [animation-delay:0.4s]"></div>
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="p-6 border-t border-white/5 bg-black/80 backdrop-blur-md">
              {previewUrl && (
                <div className="mb-4 relative w-20 h-20 group">
                  <img src={previewUrl} className="w-full h-full object-cover rounded-lg border border-[#c5a059]" />
                  <button onClick={() => {setSelectedFile(null); setPreviewUrl(null);}} className="absolute -top-2 -right-2 bg-black text-white rounded-full p-1 border border-white/20"><X className="w-3 h-3"/></button>
                </div>
              )}
              <div className="flex space-x-3 items-end">
                <div className="flex-1 flex flex-col space-y-2">
                   <div className="flex space-x-2">
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="p-3 bg-white/5 rounded-2xl text-white/40 hover:text-[#c5a059] transition-colors border border-white/10"
                        title="Upload for AI editing"
                      >
                        <ImageIcon className="w-5 h-5" />
                      </button>
                      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                   </div>
                   <input 
                    type="text" 
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder={previewUrl ? "Что изменить на фото?" : "Ваш вопрос..."}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3 text-[13px] focus:outline-none focus:border-[#c5a059]/50 transition-all text-white"
                  />
                </div>
                <button 
                  onClick={handleSendMessage}
                  disabled={!chatInput.trim() && !selectedFile}
                  className="bg-[#c5a059] text-black p-4 rounded-2xl hover:scale-105 transition-transform shadow-xl disabled:opacity-30 disabled:scale-100"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
              <p className="text-[9px] uppercase tracking-widest text-white/20 mt-4 text-center">Powered by Gemini AI 2.5 Flash</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
