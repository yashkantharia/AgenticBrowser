import React from 'react';
import { LuGithub, LuLinkedIn, LuMail } from 'lucide-react';

const Home = () => (
  <div className="bg-zinc-950 min-h-screen">
    <header className="flex justify-between items-center px-6 py-4 bg-zinc-900 rounded-b-3xl shadow-lg">
      {/* Navigation Links */}
      <nav>
        <ul className="flex space-x-4 text-zinc-100">
          <li>Home</li>
          <li>About</li>
          <li>Portfolio</li>
          <li>Skills</li>
          <li>Projects</li>
          <li>Contact</li>
        </ul>
      </nav>
    </header>

    <main className="flex flex-col items-center justify-center flex-1 p-6">
      {/* Hero Banner */}
      <div className="text-zinc-100 text-center mb-8 rounded-3xl bg-zinc-900 shadow-lg p-8 border-white/10">
        <h1 className="text-4xl font-bold">Welcome to My Portfolio</h1>
        <p className="mt-2">Your personal branding and digital presence should be as unique and impactful as you are.</p>
        <button className="bg-neutral-50 text-black px-4 py-2 rounded hover:bg-opacity-75 active:bg-opacity-90 mt-4">Contact Me</button>
      </div>

      {/* Portfolio Section */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
        <div className="bg-zinc-900 p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer border-white/10">
          <h2 className="text-xl font-semibold mb-2">Project 1</h2>
          <p className="mb-4">Short description of the project.</p>
          <button className="bg-neutral-50 text-black px-4 py-2 rounded hover:bg-opacity-75 active:bg-opacity-90">View More</button>
        </div>
        {/* Repeat for other projects */}
      </section>
    </main>

    <footer className="flex justify-center items-center bg-zinc-900 p-6 rounded-t-3xl shadow-lg">
      <div className="flex space-x-4 text-zinc-100">
        <a href="https://github.com" target="_blank" rel="noopener noreferrer"><LuGithub size={20} /></a>
        <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer"><LuLinkedIn size={20} /></a>
        <a href="mailto:example@example.com"><LuMail size={20} /></a>
      </div>
    </footer>
  </div>
);

export default Home;