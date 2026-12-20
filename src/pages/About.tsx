import { Mail, MapPin, Phone } from 'lucide-react';

export default function About() {
  return (
    <div className="bg-[#FAF8F5] dark:bg-[#111110] min-h-screen py-14 sm:py-20 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-3xl mx-auto">
        <header className="text-center pb-10 mb-12 border-b-2 border-[#161513] dark:border-[#EAE6DC]">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-red-800 dark:text-[#E05252] mb-3">
            About the Publication
          </p>
          <h1 className="text-5xl sm:text-6xl font-black font-serif tracking-tight text-[#161513] dark:text-[#EAE6DC]">
            Our Mission
          </h1>
          <p className="mt-5 text-lg text-[#5C584F] dark:text-[#9A968B] font-serif italic max-w-xl mx-auto">
            Empowering the next generation of human rights advocates in India.
          </p>
        </header>

        <div className="space-y-14">
          <section className="font-serif text-lg leading-[1.8] text-[#272622] dark:text-[#DDD8CC] article-dropcap">
            <p className="mb-5">
              Voices Rising is a platform dedicated to amplifying the voices of teenagers across India. We believe that young people are not just the leaders of tomorrow, but the changemakers of today. Our mission is to provide a safe, inspiring space for teens to write, reflect, and advocate for human rights issues that matter to them.
            </p>
            <p>
              Through thoughtful articles, discussions, and ideas, the platform encourages young minds to think critically about freedom, equality, digital rights, and social justice in modern India.
            </p>
          </section>

          <section className="border-t border-b border-[#161513] dark:border-[#32312D] py-10">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-red-800 dark:text-[#E05252] mb-6">
              Masthead
            </p>
            <div className="flex flex-col sm:flex-row items-start gap-8">
              <img
                src="https://i.postimg.cc/8CmtXyxy/me2.jpg"
                alt="Ansh Kumar"
                className="w-32 h-32 object-cover grayscale border border-[#161513] dark:border-[#EAE6DC] shrink-0"
                referrerPolicy="no-referrer"
              />
              <div>
                <h2 className="text-3xl font-bold font-serif text-[#161513] dark:text-[#EAE6DC]">
                  Ansh Kumar <span className="text-sm font-sans font-semibold text-[#5C584F] dark:text-[#9A968B]">[16 y.o]</span>
                </h2>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-red-800 dark:text-[#E05252] mt-1 mb-4">
                  Founder &amp; Editor-in-Chief
                </p>
                <p className="font-serif text-[#272622] dark:text-[#DDD8CC] leading-relaxed mb-3">
                  A student, writer, and young thinker from India, Ansh Kumar founded Voices Rising with the vision of giving teenagers a meaningful platform to express their ideas on human rights, society, and digital freedom.
                </p>
                <p className="font-serif text-[#272622] dark:text-[#DDD8CC] leading-relaxed">
                  Passionate about learning, writing, and exploring important social issues, he believes that thoughtful dialogue among young people can inspire positive change.
                </p>
              </div>
            </div>
          </section>

          <section>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#5C584F] dark:text-[#9A968B] mb-2">
              Correspondence
            </p>
            <h2 className="text-2xl font-bold font-serif text-[#161513] dark:text-[#EAE6DC] mb-6">
              Contact the Editors
            </h2>
            <div className="border border-[#161513] dark:border-[#32312D] divide-y divide-[#D8D3C8] dark:divide-[#262522]">
              <div className="flex items-center gap-4 px-6 py-4 text-sm text-[#161513] dark:text-[#EAE6DC]">
                <Mail className="h-4 w-4 text-red-800 dark:text-[#E05252] shrink-0" />
                <span className="font-medium tracking-wide">anshsxshzb@gmail.com</span>
              </div>
              <div className="flex items-center gap-4 px-6 py-4 text-sm text-[#161513] dark:text-[#EAE6DC]">
                <Phone className="h-4 w-4 text-red-800 dark:text-[#E05252] shrink-0" />
                <span className="font-medium tracking-wide">+91 95724 00433 (WA)</span>
              </div>
              <div className="flex items-center gap-4 px-6 py-4 text-sm text-[#161513] dark:text-[#EAE6DC]">
                <MapPin className="h-4 w-4 text-red-800 dark:text-[#E05252] shrink-0" />
                <span className="font-medium tracking-wide">India</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
