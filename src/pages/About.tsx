import { Mail, MapPin, Phone } from 'lucide-react';

export default function About() {
  return (
    <div className="bg-[#F8F7F4] dark:bg-[#0E0F11] min-h-screen py-16 sm:py-24 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-700 dark:text-red-400 mb-3">
            Our Story
          </p>
          <h1 className="text-4xl sm:text-6xl font-bold font-serif tracking-tight text-[#141413] dark:text-[#F2EFE9]">
            About Voices Rising
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#63615C] dark:text-[#9C9A93] font-serif italic max-w-2xl mx-auto">
            Empowering the next generation of human rights advocates in India.
          </p>
        </div>

        <div className="space-y-12">
          <section className="rounded-3xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] p-8 sm:p-10">
            <h2 className="text-2xl font-bold font-serif text-[#141413] dark:text-[#F2EFE9] mb-4">Our Mission</h2>
            <p className="text-[#4A4843] dark:text-[#C8C5BD] leading-relaxed mb-4">
              Voices Rising is a platform dedicated to amplifying the voices of teenagers across India. We believe that young people are not just the leaders of tomorrow, but the changemakers of today. Our mission is to provide a safe, inspiring space for teens to write, reflect, and advocate for human rights issues that matter to them.
            </p>
            <p className="text-[#4A4843] dark:text-[#C8C5BD] leading-relaxed">
              Through thoughtful articles, discussions, and ideas, the platform encourages young minds to think critically about freedom, equality, digital rights, and social justice in modern India.
            </p>
          </section>

          <section className="rounded-3xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] p-8 sm:p-10">
            <h2 className="text-2xl font-bold font-serif text-[#141413] dark:text-[#F2EFE9] mb-6">Founder</h2>
            <div className="flex flex-col sm:flex-row items-start gap-6">
              <img
                src="https://i.postimg.cc/8CmtXyxy/me2.jpg"
                alt="Ansh Kumar"
                className="w-28 h-28 rounded-2xl object-cover border border-[#E6E2DA] dark:border-[#272A30] shrink-0"
                referrerPolicy="no-referrer"
              />
              <div>
                <h3 className="text-xl font-bold font-serif text-[#141413] dark:text-[#F2EFE9]">
                  Ansh Kumar <span className="text-sm font-sans font-normal text-[#63615C] dark:text-[#9C9A93]">&bull; 15 y.o.</span>
                </h3>
                <p className="text-xs font-semibold uppercase tracking-wider text-red-700 dark:text-red-400 mt-1 mb-4">
                  Founder & Editor-in-Chief
                </p>
                <p className="text-sm sm:text-base text-[#4A4843] dark:text-[#C8C5BD] leading-relaxed mb-3">
                  A student, writer, and young thinker from India, Ansh Kumar founded Voices Rising with the vision of giving teenagers a meaningful platform to express their ideas on human rights, society, and digital freedom.
                </p>
                <p className="text-sm sm:text-base text-[#4A4843] dark:text-[#C8C5BD] leading-relaxed">
                  Passionate about learning, writing, and exploring important social issues, he believes that thoughtful dialogue among young people can inspire positive change.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] p-8 sm:p-10">
            <h2 className="text-2xl font-bold font-serif text-[#141413] dark:text-[#F2EFE9] mb-2">Contact Us</h2>
            <p className="text-sm text-[#63615C] dark:text-[#9C9A93] mb-6">
              Whether you want to submit an article, collaborate, or simply share your thoughts, feel free to reach out.
            </p>
            <div className="space-y-4">
              <div className="flex items-center gap-3.5 text-sm text-[#141413] dark:text-[#F2EFE9]">
                <span className="h-9 w-9 rounded-full bg-[#F8F7F4] dark:bg-white/5 border border-[#E6E2DA] dark:border-[#272A30] flex items-center justify-center">
                  <Mail className="h-4 w-4 text-red-700 dark:text-red-400" />
                </span>
                <span className="font-medium">anshsxshzb@gmail.com</span>
              </div>
              <div className="flex items-center gap-3.5 text-sm text-[#141413] dark:text-[#F2EFE9]">
                <span className="h-9 w-9 rounded-full bg-[#F8F7F4] dark:bg-white/5 border border-[#E6E2DA] dark:border-[#272A30] flex items-center justify-center">
                  <Phone className="h-4 w-4 text-red-700 dark:text-red-400" />
                </span>
                <span className="font-medium">+91 95724 00433 (WA)</span>
              </div>
              <div className="flex items-center gap-3.5 text-sm text-[#141413] dark:text-[#F2EFE9]">
                <span className="h-9 w-9 rounded-full bg-[#F8F7F4] dark:bg-white/5 border border-[#E6E2DA] dark:border-[#272A30] flex items-center justify-center">
                  <MapPin className="h-4 w-4 text-red-700 dark:text-red-400" />
                </span>
                <span className="font-medium">India</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
