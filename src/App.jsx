import React, { useState, useEffect } from "react";
import { Analytics } from "@vercel/analytics/react";
import "./App.css";

export default function App() {
    const [activeTab, setActiveTab] = useState("Solutions");
    const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
    const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);
    const [enquirySuccess, setEnquirySuccess] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        company: "",
        message: "",
        tier: "Strategic Integration",
    });
    const [formErrors, setFormErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Careers form states
    const [isCareersOpen, setIsCareersOpen] = useState(false);
    const [careerFormData, setCareerFormData] = useState({
        name: "",
        email: "",
        link: "",
        message: "",
        position: "General Application",
    });
    const [careerFormErrors, setCareerFormErrors] = useState({});
    const [isCareersSubmitting, setIsCareersSubmitting] = useState(false);
    const [careerSuccess, setCareerSuccess] = useState(false);
    const [uploadedFile, setUploadedFile] = useState(null);
    const [uploadedFileObject, setUploadedFileObject] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [appReference, setAppReference] = useState("");

    // Scroll reveal setup
    useEffect(() => {
        let observer;
        const timer = setTimeout(() => {
            const observerOptions = {
                threshold: 0.1,
                rootMargin: "0px 0px -50px 0px",
            };

            observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add(
                            "opacity-100",
                            "translate-y-0",
                        );
                        entry.target.classList.remove(
                            "opacity-0",
                            "translate-y-10",
                        );
                    }
                });
            }, observerOptions);

            const elements = document.querySelectorAll(".reveal-on-scroll");
            elements.forEach((el) => observer.observe(el));

            if (activeTab === "Solutions") {
                const element = document.getElementById("solutions-top");
                if (element) {
                    const yOffset = -80;
                    const y =
                        element.getBoundingClientRect().top +
                        window.pageYOffset +
                        yOffset;
                    window.scrollTo({
                        top: y,
                        behavior: "smooth",
                    });
                }
            } else {
                window.scrollTo({
                    top: 0,
                    behavior: "smooth",
                });
            }
        }, 100);

        return () => {
            clearTimeout(timer);
            if (observer) {
                observer.disconnect();
            }
        };
    }, [activeTab]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (formErrors[name]) {
            setFormErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const validateForm = () => {
        const errors = {};
        if (!formData.name.trim()) errors.name = "Name is required";
        if (!formData.email.trim()) {
            errors.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            errors.email = "Please enter a valid corporate email";
        }
        if (!formData.company.trim())
            errors.company = "Company name is required";
        return errors;
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        const errors = validateForm();
        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            return;
        }

        setIsSubmitting(true);
        // Simulate API request
        setTimeout(() => {
            setIsSubmitting(false);
            setEnquirySuccess(true);
            setTimeout(() => {
                // Reset form and close modal after success showing
                setIsEnquiryOpen(false);
                setEnquirySuccess(false);
                setFormData({
                    name: "",
                    email: "",
                    company: "",
                    message: "",
                    tier: "Strategic Integration",
                });
            }, 3000);
        }, 1500);
    };

    // Career Form Handlers
    const handleCareerInputChange = (e) => {
        const { name, value } = e.target;
        setCareerFormData((prev) => ({ ...prev, [name]: value }));
        if (careerFormErrors[name]) {
            setCareerFormErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const validateCareerForm = () => {
        const errors = {};
        if (!careerFormData.name.trim()) errors.name = "Full name is required";
        if (!careerFormData.email.trim()) {
            errors.email = "Email is required";
        } else if (!/\S+@\S+\.\S+/.test(careerFormData.email)) {
            errors.email = "Please enter a valid email address";
        }
        if (!careerFormData.link.trim()) {
            errors.link = "LinkedIn or Portfolio URL is required";
        } else if (
            !/^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/\S*)?$/.test(
                careerFormData.link.trim(),
            )
        ) {
            errors.link = "Please enter a valid URL";
        }
        if (!uploadedFile) {
            errors.file = "Please upload your resume";
        }
        return errors;
    };

    const handleCareerSubmit = (e) => {
        e.preventDefault();
        const errors = validateCareerForm();
        if (Object.keys(errors).length > 0) {
            setCareerFormErrors(errors);
            return;
        }

        setIsCareersSubmitting(true);
        // Simulate API request
        setTimeout(() => {
            setIsCareersSubmitting(false);
            const refId = `Z-APPL-${Math.floor(100000 + Math.random() * 900000)}`;
            setAppReference(refId);
            setCareerSuccess(true);
            setTimeout(() => {
                // Reset form and close modal after success showing
                setIsCareersOpen(false);
                setCareerSuccess(false);
                setCareerFormData({
                    name: "",
                    email: "",
                    link: "",
                    message: "",
                    position: "General Application",
                });
                setUploadedFile(null);
                setUploadedFileObject(null);
                setAppReference("");
            }, 4000);
        }, 1500);
    };

    const processFile = (file) => {
        if (file) {
            const allowedExtensions = [".pdf", ".doc", ".docx"];
            const fileExtension = file.name
                .substring(file.name.lastIndexOf("."))
                .toLowerCase();
            if (!allowedExtensions.includes(fileExtension)) {
                setCareerFormErrors((prev) => ({
                    ...prev,
                    file: "Supported formats are PDF, DOC, or DOCX",
                }));
                return;
            }
            if (file.size > 5 * 1024 * 1024) {
                setCareerFormErrors((prev) => ({
                    ...prev,
                    file: "File size must be under 5MB",
                }));
                return;
            }
            setUploadedFile({
                name: file.name,
                size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
            });
            setUploadedFileObject(file);
            setCareerFormErrors((prev) => ({ ...prev, file: "" }));
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        processFile(file);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        processFile(file);
    };

    const simulateFileUpload = () => {
        setUploadedFile({
            name: "cv_resume_submission.pdf",
            size: "1.42 MB",
        });
        setUploadedFileObject({
            name: "cv_resume_submission.pdf",
            size: 1.42 * 1024 * 1024,
            isDemo: true,
        });
        setCareerFormErrors((prev) => ({ ...prev, file: "" }));
    };

    const removeUploadedFile = () => {
        setUploadedFile(null);
        setUploadedFileObject(null);
    };

    const navItems = ["Solutions", "Vision", "Dashboard"];

    return (
        <div className="min-h-screen bg-background text-on-background font-body-md selection:bg-primary-container selection:text-on-primary-container relative overflow-x-hidden">
            {/* Background Lights */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none -z-10">
                <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-primary/5 rounded-full blur-[150px] animate-pulse duration-[8000ms]"></div>
                <div className="absolute top-[40%] right-[-10%] w-[40vw] h-[40vw] bg-tertiary/5 rounded-full blur-[120px] animate-pulse duration-[6000ms]"></div>
            </div>

            {/* Top Navigation */}
            <header className="fixed top-0 w-full z-50 bg-background/90 backdrop-blur-md border-b border-outline-variant/15">
                <nav className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop h-20 flex justify-between items-center">
                    <div
                        className="flex items-center gap-3 cursor-pointer group"
                        onClick={() => {
                            setActiveTab("Solutions");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                    >
                        <img
                            alt="ZILIOS Logo"
                            className="h-10 w-10 object-contain transition-transform duration-500 group-hover:rotate-180"
                            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDJrOwrMNTxHPHlAMIfTHS0WJV_JQogvnF52a9J5bDdBE_8e3B5zqRBbRBIwlCId98zq7kcrvF1SVjRVRBEvv7TzODwwCzO_ziUboNPu7j9Uo4GQNtNq_twJuvfcpX407Zeh6zDBJdUepRrbsZSokec8ghBWGLIfaI3iYONzwEx73yeA2gEycQN01zoPMFsBxUS8E4Uar5mN371J1cy3xf_7FXvMMblI5rhiBjRmZ1itBh2llhGzqWdVmlWVku6qIEziGsDVFdq53I"
                        />
                        <span className="font-headline-md text-headline-md font-bold tracking-tight text-on-surface">
                            ZILIOS
                        </span>
                    </div>

                    <div className="hidden md:flex items-center gap-10">
                        {navItems.map((item) => (
                            <a
                                key={item}
                                href={`#${item.toLowerCase()}`}
                                onClick={(e) => {
                                    e.preventDefault();
                                    if (activeTab === item) {
                                        if (item === "Solutions") {
                                            const element =
                                                document.getElementById(
                                                    "solutions-top",
                                                );
                                            if (element) {
                                                const yOffset = -80;
                                                const y =
                                                    element.getBoundingClientRect()
                                                        .top +
                                                    window.pageYOffset +
                                                    yOffset;
                                                window.scrollTo({
                                                    top: y,
                                                    behavior: "smooth",
                                                });
                                            }
                                        } else {
                                            window.scrollTo({
                                                top: 0,
                                                behavior: "smooth",
                                            });
                                        }
                                    } else {
                                        setActiveTab(item);
                                    }
                                }}
                                className={`font-label-caps transition-all duration-300 pb-1 border-b-2 ${
                                    activeTab === item
                                        ? "text-primary border-primary font-bold"
                                        : "text-on-surface-variant border-transparent hover:text-primary hover:border-primary/50"
                                }`}
                            >
                                {item}
                            </a>
                        ))}
                    </div>

                    <button
                        onClick={() => setIsEnquiryOpen(true)}
                        className="bg-primary hover:bg-primary/95 text-on-primary px-6 md:px-8 py-3 rounded-lg font-label-caps transition-all duration-300 scale-95 hover:scale-100 active:scale-95 shadow-md shadow-primary/10 hover:shadow-primary/20 inset-glow cursor-pointer"
                    >
                        Enquire Now
                    </button>
                </nav>
            </header>

            <main className="pt-20">
                {activeTab === "Solutions" ? (
                    <>
                        {/* Hero Section */}
                        <section
                            id="solutions-top"
                            className="relative min-h-[85vh] flex flex-col items-center justify-center text-center px-margin-mobile md:px-margin-desktop overflow-hidden py-margin-desktop"
                        >
                            <div className="max-w-4xl z-10 reveal-on-scroll transition-all duration-1000 opacity-0 translate-y-10">
                                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/20 bg-primary/5 text-primary font-label-caps text-xs mb-8 animate-bounce">
                                    <span className="material-symbols-outlined text-sm font-bold">
                                        auto_awesome
                                    </span>
                                    State of the Art AI for Enterprises
                                </div>
                                <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg text-on-surface mb-gutter leading-tight">
                                    The Future of Intelligence,{" "}
                                    <span className="text-primary italic">
                                        Refined.
                                    </span>
                                </h1>
                                <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto mb-10 leading-relaxed">
                                    Empowering high-tier enterprises with AI
                                    analytics that harmonize timeless human
                                    strategy with precision-engineered machine
                                    intelligence.
                                </p>
                                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                                    <button
                                        onClick={() => setIsEnquiryOpen(true)}
                                        className="w-full sm:w-auto burnished-gold-gradient text-on-primary px-10 py-5 rounded-lg font-label-caps font-bold transition-all duration-300 hover:scale-[1.03] active:scale-95 inset-glow shadow-lg shadow-primary/10 hover:shadow-primary/25 cursor-pointer"
                                    >
                                        Begin Transformation
                                    </button>
                                    <button
                                        onClick={() =>
                                            setIsMethodologyOpen(true)
                                        }
                                        className="w-full sm:w-auto border border-inverse-surface/20 hover:border-inverse-surface/60 text-inverse-surface px-10 py-5 rounded-lg font-label-caps transition-all duration-300 hover:bg-surface-container cursor-pointer"
                                    >
                                        Explore Methodology
                                    </button>
                                </div>
                            </div>

                            {/* Decorative Grid Lines */}
                            <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(197,160,89,0.08),rgba(255,255,255,0))] pointer-events-none"></div>
                        </section>

                        {/* Values Section */}
                        <section
                            id="solutions"
                            className="py-margin-desktop bg-surface-container-low border-y border-outline-variant/10"
                        >
                            <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
                                <div className="text-center mb-16 reveal-on-scroll transition-all duration-1000 opacity-0 translate-y-10">
                                    <span className="font-label-caps text-primary tracking-widest uppercase mb-4 block">
                                        Core Tenets
                                    </span>
                                    <h2 className="font-display-lg text-headline-lg text-on-surface">
                                        Designed for Strategic Distinction
                                    </h2>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
                                    {/* Value Card 1 */}
                                    <div className="p-10 hairline-border bg-background rounded-xl bronze-shadow group hover:border-primary/40 hover:-translate-y-1 transition-all duration-500 reveal-on-scroll opacity-0 translate-y-10">
                                        <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-8 transition-transform duration-500 group-hover:rotate-12">
                                            <span className="material-symbols-outlined text-primary text-2xl font-bold">
                                                auto_awesome
                                            </span>
                                        </div>
                                        <h3 className="font-headline-md text-headline-md text-on-surface mb-4 group-hover:text-primary transition-colors">
                                            Wisdom &amp; Insight
                                        </h3>
                                        <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                                            Beyond data processing, we extract
                                            the narrative. Our AI mirrors human
                                            intuition to provide depth that
                                            standard analytics miss.
                                        </p>
                                    </div>

                                    {/* Value Card 2 */}
                                    <div className="p-10 hairline-border bg-background rounded-xl bronze-shadow group hover:border-primary/40 hover:-translate-y-1 transition-all duration-500 reveal-on-scroll opacity-0 translate-y-10 delay-100">
                                        <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-8 transition-transform duration-500 group-hover:scale-110">
                                            <span className="material-symbols-outlined text-primary text-2xl font-bold">
                                                bolt
                                            </span>
                                        </div>
                                        <h3 className="font-headline-md text-headline-md text-on-surface mb-4 group-hover:text-primary transition-colors">
                                            Innovation &amp; Energy
                                        </h3>
                                        <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                                            Harnessing dynamic algorithms that
                                            evolve with your market. We provide
                                            the momentum required for the modern
                                            innovator.
                                        </p>
                                    </div>

                                    {/* Value Card 3 */}
                                    <div className="p-10 hairline-border bg-background rounded-xl bronze-shadow group hover:border-primary/40 hover:-translate-y-1 transition-all duration-500 reveal-on-scroll opacity-0 translate-y-10 delay-200">
                                        <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-8 transition-transform duration-500 group-hover:rotate-[-12deg]">
                                            <span className="material-symbols-outlined text-primary text-2xl font-bold">
                                                diamond
                                            </span>
                                        </div>
                                        <h3 className="font-headline-md text-headline-md text-on-surface mb-4 group-hover:text-primary transition-colors">
                                            Premium Quality
                                        </h3>
                                        <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                                            Every interface, every report, and
                                            every interaction is crafted for the
                                            executive who demands architectural
                                            perfection.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Intelligence / Bento Grid Capabilities */}
                        <section
                            id="intelligence"
                            className="py-32 px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto"
                        >
                            <div className="text-center mb-20 reveal-on-scroll transition-all duration-1000 opacity-0 translate-y-10">
                                <span className="font-label-caps text-primary tracking-widest uppercase mb-4 block">
                                    Capabilities
                                </span>
                                <h2 className="font-display-lg text-headline-lg md:text-headline-lg text-on-surface">
                                    Architecting Tomorrow's Solutions
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter h-auto md:h-[600px]">
                                {/* Featured Main Bento Card */}
                                <div className="md:col-span-8 bg-inverse-surface rounded-2xl p-8 md:p-12 flex flex-col justify-end relative overflow-hidden group reveal-on-scroll transition-all duration-1000 opacity-0 translate-y-10 shadow-lg">
                                    <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface via-inverse-surface/40 to-transparent z-10"></div>
                                    <img
                                        alt="System Visualization"
                                        className="absolute inset-0 w-full h-full object-cover opacity-20 group-hover:scale-[1.04] transition-transform duration-1000"
                                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDTxfFR0J_TEgCheebekbYuI1-amZg-U9sIdfQh_zmCEXZhcpVMPBJs6t-AdljKcWdjcvVnNtrDkk7G4DqnA9r6HL-1eFIq2UYZVESNlBuTfdcr1ltSfY9OGPY1PUK2RVZv4fXcSXckBn1v7g3h3ASO_dYtTAtlzpuLY3CBnQgcjrKw95plwZ6n8t3X1cMp5s-Mmm3NdO-DRzbTRQ1HicRwE6lg3b0kso8rjXBCbdLz3lcyEhNnYJCYzL4lc25bBAqsXxC7t5As-4U"
                                    />
                                    <div className="relative z-20">
                                        <span className="font-label-caps text-primary-container mb-4 block">
                                            Core Intelligence
                                        </span>
                                        <h3 className="font-headline-lg text-headline-lg text-surface mb-4">
                                            Predictive Strategic Alignment
                                        </h3>
                                        <p className="font-body-md text-surface-variant max-w-xl leading-relaxed">
                                            Our proprietary engine anticipates
                                            market shifts before they occur,
                                            allowing your enterprise to pivot
                                            with absolute confidence and
                                            historical wisdom.
                                        </p>
                                    </div>
                                </div>

                                {/* Side Column Layout */}
                                <div className="md:col-span-4 flex flex-col gap-gutter">
                                    {/* Side Top Bento Card */}
                                    <div className="flex-1 bg-background hairline-border rounded-2xl p-8 flex flex-col justify-between border-primary/10 hover:border-primary/30 transition-all duration-500 bronze-shadow group reveal-on-scroll opacity-0 translate-y-10 delay-100">
                                        <div className="w-12 h-12 rounded-full border border-primary/30 flex items-center justify-center transition-colors group-hover:bg-primary/5">
                                            <span className="material-symbols-outlined text-primary font-bold">
                                                shield
                                            </span>
                                        </div>
                                        <div>
                                            <h4 className="font-headline-md text-headline-md text-on-surface mb-2">
                                                Ethical Core
                                            </h4>
                                            <p className="font-body-md text-on-surface-variant leading-relaxed">
                                                Zero-bias AI processing designed
                                                for global compliance and
                                                prestige standards.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Side Bottom Bento Card */}
                                    <div className="flex-1 bg-primary-container rounded-2xl p-8 flex flex-col justify-between text-on-primary-container hover:scale-[1.02] transition-transform duration-500 shadow-md group reveal-on-scroll opacity-0 translate-y-10 delay-200">
                                        <div className="w-12 h-12 rounded-full bg-on-primary-container flex items-center justify-center">
                                            <span className="material-symbols-outlined text-primary-container font-bold">
                                                hub
                                            </span>
                                        </div>
                                        <div>
                                            <h4 className="font-headline-md text-headline-md mb-2">
                                                Neural Ecosystem
                                            </h4>
                                            <p className="font-body-md opacity-90 leading-relaxed">
                                                Seamless integration across your
                                                entire digital architecture and
                                                legacy systems.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Dashboard Placeholder Section with interactive visual */}
                        <section
                            id="dashboard"
                            className="py-24 px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto"
                        >
                            <div className="bg-inverse-surface rounded-3xl p-8 md:p-16 relative overflow-hidden shadow-2xl reveal-on-scroll opacity-0 translate-y-10">
                                <div className="absolute top-[-10%] right-[-10%] w-[300px] h-[300px] bg-primary/10 rounded-full blur-[100px]"></div>

                                <div className="max-w-xl relative z-10 mb-12">
                                    <span className="font-label-caps text-primary-container tracking-widest uppercase mb-4 block">
                                        The Portal
                                    </span>
                                    <h2 className="font-display-lg text-headline-lg text-surface mb-6">
                                        Real-Time Cognitive Dashboard
                                    </h2>
                                    <p className="font-body-md text-surface-variant leading-relaxed">
                                        Take control of your data with our
                                        bespoke interface, designed exclusively
                                        for executive decision-makers. Watch
                                        neural networks analyze international
                                        trade, compliance risks, and market
                                        dynamics in real-time.
                                    </p>
                                </div>

                                {/* Dashboard Mockup UI */}
                                <div className="relative border border-surface-variant/10 rounded-xl bg-background/5 backdrop-blur-md p-6 overflow-hidden shadow-2xl bronze-shadow">
                                    <div className="flex justify-between items-center border-b border-surface-variant/10 pb-4 mb-6">
                                        <div className="flex gap-2">
                                            <div className="w-3 h-3 rounded-full bg-primary-container"></div>
                                            <div className="w-3 h-3 rounded-full bg-secondary-fixed-dim"></div>
                                            <div className="w-3 h-3 rounded-full bg-surface-dim"></div>
                                        </div>
                                        <div className="px-4 py-1.5 rounded bg-surface-variant/10 text-surface text-xs font-label-caps">
                                            ZILIOS SECURE CORE
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="p-5 rounded-lg bg-surface-variant/5 border border-surface-variant/5">
                                            <div className="text-surface-variant text-xs font-label-caps">
                                                Strategic Confidence
                                            </div>
                                            <div className="text-3xl font-bold text-surface mt-2">
                                                98.4%
                                            </div>
                                            <div className="text-xs text-primary-container mt-2 flex items-center gap-1">
                                                <span className="material-symbols-outlined text-xs">
                                                    trending_up
                                                </span>{" "}
                                                +0.4% from yesterday
                                            </div>
                                        </div>
                                        <div className="p-5 rounded-lg bg-surface-variant/5 border border-surface-variant/5">
                                            <div className="text-surface-variant text-xs font-label-caps">
                                                Neural Active Nodes
                                            </div>
                                            <div className="text-3xl font-bold text-surface mt-2">
                                                4,096
                                            </div>
                                            <div className="text-xs text-primary-container mt-2 flex items-center gap-1">
                                                <span className="material-symbols-outlined text-xs">
                                                    done_all
                                                </span>{" "}
                                                All systems nominal
                                            </div>
                                        </div>
                                        <div className="p-5 rounded-lg bg-surface-variant/5 border border-surface-variant/5">
                                            <div className="text-surface-variant text-xs font-label-caps">
                                                Processing Speed
                                            </div>
                                            <div className="text-3xl font-bold text-surface mt-2">
                                                1.2 PetaFLOPs
                                            </div>
                                            <div className="text-xs text-secondary-fixed-dim mt-2 flex items-center gap-1">
                                                <span className="material-symbols-outlined text-xs">
                                                    bolt
                                                </span>{" "}
                                                Premium Dedicated Bandwidth
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-6 p-5 rounded-lg bg-surface-variant/5 border border-surface-variant/5 flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="w-2.5 h-2.5 rounded-full bg-primary animate-ping"></div>
                                            <span className="text-surface-variant text-sm">
                                                Processing neural analytics for
                                                global markets...
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => {
                                                setActiveTab("Dashboard");
                                                window.scrollTo({
                                                    top: 0,
                                                    behavior: "smooth",
                                                });
                                            }}
                                            className="text-primary hover:text-primary-container transition-colors text-sm font-label-caps font-bold cursor-pointer"
                                        >
                                            Launch Active Dashboard &rarr;
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Careers Section */}
                        <section
                            id="careers"
                            className="py-24 bg-surface-container-low border-y border-outline-variant/10"
                        >
                            <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
                                <div className="text-center mb-16 reveal-on-scroll transition-all duration-1000 opacity-0 translate-y-10">
                                    <span className="font-label-caps text-primary tracking-widest uppercase mb-4 block">
                                        Careers
                                    </span>
                                    <h2 className="font-display-lg text-headline-lg text-on-surface mb-4">
                                        Join Zilios Intelligence
                                    </h2>
                                    <p className="font-body-lg text-on-surface-variant max-w-2xl mx-auto leading-relaxed">
                                        We are building the interface between
                                        legacy human strategy and
                                        state-of-the-art machine intelligence.
                                        Find your role in defining the future of
                                        enterprise wisdom.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
                                    {/* Job 1 */}
                                    <div className="p-8 hairline-border bg-background rounded-xl bronze-shadow group hover:border-primary/40 hover:-translate-y-1 transition-all duration-500 flex flex-col justify-between reveal-on-scroll opacity-0 translate-y-10">
                                        <div>
                                            <div className="flex justify-between items-start gap-4 mb-6">
                                                <span className="text-xs font-label-caps bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-bold">
                                                    Intelligence Group
                                                </span>
                                            </div>
                                            <h3 className="font-headline-md text-xl font-bold text-on-surface mb-4 group-hover:text-primary transition-colors">
                                                Principal AI Scientist
                                            </h3>
                                            <p className="font-body-md text-sm text-on-surface-variant leading-relaxed mb-6">
                                                Advance the frontiers of
                                                enterprise AI alignment. Lead
                                                research in high-integrity
                                                neural networks, reinforcement
                                                learning, and zero-leakage
                                                training structures.
                                            </p>
                                            <ul className="space-y-2 mb-8 text-xs text-on-surface-variant">
                                                <li className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-xs text-primary font-bold">
                                                        check
                                                    </span>{" "}
                                                    PyTorch, JAX, Distributed
                                                    Training
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-xs text-primary font-bold">
                                                        check
                                                    </span>{" "}
                                                    PhD in Machine Learning or
                                                    equivalent
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-xs text-primary font-bold">
                                                        check
                                                    </span>{" "}
                                                    Experience with RLHF &
                                                    alignment research
                                                </li>
                                            </ul>
                                        </div>
                                        <button
                                            onClick={() => {
                                                setCareerFormData((prev) => ({
                                                    ...prev,
                                                    position:
                                                        "Principal AI Scientist",
                                                }));
                                                setIsCareersOpen(true);
                                            }}
                                            className="w-full border border-primary/20 group-hover:border-primary/80 group-hover:bg-primary/5 text-primary py-3 rounded-lg font-label-caps text-xs font-bold transition-all cursor-pointer text-center"
                                        >
                                            Apply for Role
                                        </button>
                                    </div>

                                    {/* Job 2 */}
                                    <div className="p-8 hairline-border bg-background rounded-xl bronze-shadow group hover:border-primary/40 hover:-translate-y-1 transition-all duration-500 flex flex-col justify-between reveal-on-scroll opacity-0 translate-y-10 delay-100">
                                        <div>
                                            <div className="flex justify-between items-start gap-4 mb-6">
                                                <span className="text-xs font-label-caps bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-bold">
                                                    Design & Interface
                                                </span>
                                            </div>
                                            <h3 className="font-headline-md text-xl font-bold text-on-surface mb-4 group-hover:text-primary transition-colors">
                                                Lead Cognitive Designer
                                            </h3>
                                            <p className="font-body-md text-sm text-on-surface-variant leading-relaxed mb-6">
                                                Craft immersive interfaces for
                                                executive decision-making. Map
                                                complex high-dimensional models
                                                into premium, simple data
                                                visualization pathways.
                                            </p>
                                            <ul className="space-y-2 mb-8 text-xs text-on-surface-variant">
                                                <li className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-xs text-primary font-bold">
                                                        check
                                                    </span>{" "}
                                                    Premium React/Vite
                                                    development
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-xs text-primary font-bold">
                                                        check
                                                    </span>{" "}
                                                    5+ years in high-end UI/UX &
                                                    motion design
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-xs text-primary font-bold">
                                                        check
                                                    </span>{" "}
                                                    Expert in interactive data
                                                    visualization
                                                </li>
                                            </ul>
                                        </div>
                                        <button
                                            onClick={() => {
                                                setCareerFormData((prev) => ({
                                                    ...prev,
                                                    position:
                                                        "Lead Cognitive Designer",
                                                }));
                                                setIsCareersOpen(true);
                                            }}
                                            className="w-full border border-primary/20 group-hover:border-primary/80 group-hover:bg-primary/5 text-primary py-3 rounded-lg font-label-caps text-xs font-bold transition-all cursor-pointer text-center"
                                        >
                                            Apply for Role
                                        </button>
                                    </div>

                                    {/* Job 3 */}
                                    <div className="p-8 hairline-border bg-background rounded-xl bronze-shadow group hover:border-primary/40 hover:-translate-y-1 transition-all duration-500 flex flex-col justify-between reveal-on-scroll opacity-0 translate-y-10 delay-200">
                                        <div>
                                            <div className="flex justify-between items-start gap-4 mb-6">
                                                <span className="text-xs font-label-caps bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-bold">
                                                    Infrastructure Group
                                                </span>
                                            </div>
                                            <h3 className="font-headline-md text-xl font-bold text-on-surface mb-4 group-hover:text-primary transition-colors">
                                                Senior Security Architect
                                            </h3>
                                            <p className="font-body-md text-sm text-on-surface-variant leading-relaxed mb-6">
                                                Maintain security isolation
                                                across federated models. Design
                                                cryptographic channels and
                                                hardware enclave strategies for
                                                private-cloud enterprise setups.
                                            </p>
                                            <ul className="space-y-2 mb-8 text-xs text-on-surface-variant">
                                                <li className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-xs text-primary font-bold">
                                                        check
                                                    </span>{" "}
                                                    Zero-Knowledge Proofs &
                                                    Enclave Dev
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-xs text-primary font-bold">
                                                        check
                                                    </span>{" "}
                                                    Rust, C++, Kubernetes
                                                    orchestration
                                                </li>
                                                <li className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-xs text-primary font-bold">
                                                        check
                                                    </span>{" "}
                                                    6+ years designing
                                                    enterprise security nets
                                                </li>
                                            </ul>
                                        </div>
                                        <button
                                            onClick={() => {
                                                setCareerFormData((prev) => ({
                                                    ...prev,
                                                    position:
                                                        "Senior Security Architect",
                                                }));
                                                setIsCareersOpen(true);
                                            }}
                                            className="w-full border border-primary/20 group-hover:border-primary/80 group-hover:bg-primary/5 text-primary py-3 rounded-lg font-label-caps text-xs font-bold transition-all cursor-pointer text-center"
                                        >
                                            Apply for Role
                                        </button>
                                    </div>
                                </div>

                                <div className="mt-12 text-center reveal-on-scroll opacity-0 translate-y-10">
                                    <p className="text-on-surface-variant text-sm mb-4">
                                        Don't see a specific role that matches
                                        your expertise?
                                    </p>
                                    <button
                                        onClick={() => {
                                            setCareerFormData((prev) => ({
                                                ...prev,
                                                position: "General Application",
                                            }));
                                            setIsCareersOpen(true);
                                        }}
                                        className="text-primary hover:text-primary/80 font-label-caps font-bold text-sm inline-flex items-center gap-2 transition-all hover:gap-3 cursor-pointer"
                                    >
                                        Send a General Application{" "}
                                        <span className="material-symbols-outlined text-sm">
                                            arrow_forward
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </section>

                        {/* CTA Section */}
                        <section className="py-margin-desktop reveal-on-scroll opacity-0 translate-y-10">
                            <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
                                <div className="bg-inverse-surface rounded-2xl p-12 md:p-20 text-center relative overflow-hidden shadow-xl">
                                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                                    <div className="relative z-10">
                                        <h2 className="font-display-lg text-headline-lg text-surface mb-6">
                                            Ready to redefine your horizon?
                                        </h2>
                                        <p className="font-body-lg text-surface-variant max-w-2xl mx-auto mb-10 leading-relaxed">
                                            Join the ranks of the world's most
                                            visionary leaders who trust Zilios
                                            for their strategic intelligence.
                                        </p>
                                        <button
                                            onClick={() =>
                                                setIsEnquiryOpen(true)
                                            }
                                            className="burnished-gold-gradient text-on-primary px-12 py-5 rounded-lg font-label-caps font-bold transition-all duration-300 hover:scale-105 active:scale-95 shadow-xl shadow-primary/20 cursor-pointer"
                                        >
                                            Request Private Access
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </>
                ) : activeTab === "Vision" ? (
                    <>
                        {/* New Vision page sections from vision.html */}
                        {/* Hero Section */}
                        <header className="relative pt-40 pb-20 md:pt-60 md:pb-32 px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto reveal-on-scroll transition-all duration-1000 opacity-0 translate-y-10">
                            <div className="max-w-4xl">
                                <span className="font-label-caps text-primary tracking-[0.3em] mb-6 block">
                                    OUR PHILOSOPHY
                                </span>
                                <h1 className="font-display-lg-mobile md:font-display-lg text-display-lg-mobile md:text-display-lg text-on-background leading-tight mb-8">
                                    A Legacy of Wisdom,
                                    <br />a Future of Innovation.
                                </h1>
                                <div className="w-24 h-1 bg-primary mb-12"></div>
                            </div>
                        </header>

                        {/* Split-Screen Section */}
                        <section className="grid grid-cols-1 md:grid-cols-2 gap-0 min-h-[819px] items-stretch border-y border-outline-variant/15 reveal-on-scroll transition-all duration-1000 opacity-0 translate-y-10">
                            {/* Left side: Narrative Text */}
                            <div className="flex flex-col justify-center px-margin-mobile md:px-margin-desktop py-20 md:py-32 bg-surface">
                                <div className="max-w-md">
                                    <h2 className="font-headline-lg text-headline-lg mb-8 text-on-surface">
                                        The Zilios Genesis
                                    </h2>
                                    <div className="space-y-6 text-on-surface-variant leading-relaxed">
                                        <p className="font-body-lg text-body-lg">
                                            Founded on the belief that data
                                            without context is mere noise,
                                            Zilios represents a bridge between
                                            eras. We honor the deep analytical
                                            rigor of the past while wielding the
                                            transformative power of tomorrow’s
                                            artificial intelligence.
                                        </p>
                                        <p className="font-body-md text-body-md">
                                            Our journey began in the high-stakes
                                            corridors of global finance and
                                            humanitarian logistics. We realized
                                            that the most sophisticated systems
                                            often lacked the one element that
                                            defines true success: human
                                            foresight.
                                        </p>
                                        <p className="font-body-md text-body-md">
                                            Today, we build "Enlightened
                                            Intelligence"—systems designed not
                                            just to process, but to understand.
                                            We provide the clarity required to
                                            lead with confidence in an era of
                                            unprecedented complexity.
                                        </p>
                                    </div>
                                    <div
                                        onClick={() =>
                                            setIsMethodologyOpen(true)
                                        }
                                        className="mt-12 flex items-center gap-4 group cursor-pointer"
                                    >
                                        <span className="font-label-caps text-primary group-hover:tracking-widest transition-all duration-300">
                                            EXPLORE OUR METHODOLOGY
                                        </span>
                                        <span className="material-symbols-outlined text-primary text-lg">
                                            arrow_forward
                                        </span>
                                    </div>
                                </div>
                            </div>
                            {/* Right side: Architectural Image */}
                            <div className="relative overflow-hidden min-h-[500px] md:min-h-full">
                                <img
                                    className="absolute inset-0 w-full h-full object-cover"
                                    alt="A grand, ultra-modern architectural structure featuring sweeping curves of burnished gold and polished dark espresso steel. The lighting is dramatic, high-contrast chiaroscuro, emphasizing the interplay between shadow and golden reflections. The style is premium minimalist, evoking a sense of timeless prestige and futuristic intelligence. The atmosphere is serene, captured during the golden hour to enhance the warm, organic color palette."
                                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuCYGt_OqVBs-g4if4huIbmxkHPcAo7nmBtoWauFKSa9yLEwaH9i68uOl8vopgfbJPjzOKJQm3HClrPY2mlYzI_7fkGTZc-oGp1g1xF1GrEWS9ndpHvoUpagm2YMeJF02aOerQf6D_RVF7x-rfzdZr6iKAiT0f1fhWiEnyIqJbFIIm4tnP7E3slxwylMyhnouaxUh2qa6VTogZZM59P3n2tCOGjR2-eRkN3JifiE-CCH1ls2AT--WGqZIu5_CSrr02KNnofyAwle8sU"
                                />
                                <div className="absolute inset-0 bg-primary/5 mix-blend-multiply"></div>
                                {/* Accent overlay */}
                                <div className="absolute bottom-12 right-12 p-8 bg-background/90 backdrop-blur-md border border-outline/10 hidden md:block max-w-xs">
                                    <p className="font-label-caps text-on-surface text-[10px] leading-relaxed">
                                        STU-042 // FOUNDATIONAL ARCHITECTURE
                                        <br />
                                        ZILIOS INTELLIGENCE RESEARCH HUB
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* Quote Section */}
                        <section className="py-32 md:py-48 px-margin-mobile md:px-margin-desktop text-center bg-background reveal-on-scroll transition-all duration-1000 opacity-0 translate-y-10">
                            <div className="max-w-4xl mx-auto">
                                <span
                                    className="material-symbols-outlined text-primary text-5xl mb-8"
                                    style={{
                                        fontVariationSettings: "'FILL' 1",
                                    }}
                                >
                                    format_quote
                                </span>
                                <blockquote className="font-display-lg-mobile md:font-headline-lg text-display-lg-mobile md:text-headline-lg text-on-surface italic leading-snug mb-10">
                                    "Innovation without wisdom is chaos; wisdom
                                    without innovation is stagnation."
                                </blockquote>
                                <div className="flex items-center justify-center gap-4">
                                    <div className="h-px w-8 bg-outline-variant"></div>
                                    <cite className="font-label-caps text-on-surface-variant not-italic tracking-[0.2em]">
                                        THE ZILIOS MANIFESTO
                                    </cite>
                                    <div className="h-px w-8 bg-outline-variant"></div>
                                </div>
                            </div>
                        </section>

                        {/* Pillar Grid (Bento Style) */}
                        <section className="pb-32 px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto reveal-on-scroll transition-all duration-1000 opacity-0 translate-y-10">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
                                {/* Card 1 */}
                                <div className="md:col-span-2 group relative p-10 bg-surface-container border border-outline-variant/15 flex flex-col justify-end min-h-[400px] transition-custom hover:border-primary/40">
                                    <div className="absolute top-10 right-10 opacity-10 group-hover:opacity-100 transition-opacity">
                                        <span className="material-symbols-outlined text-primary text-6xl">
                                            account_balance
                                        </span>
                                    </div>
                                    <h3 className="font-headline-md text-headline-md mb-4">
                                        Ethical Guardianship
                                    </h3>
                                    <p className="font-body-md text-on-surface-variant max-w-md">
                                        We ensure every algorithmic decision
                                        aligns with human values. Our Ethics
                                        Board serves as the final checkpoint for
                                        all AI model deployments.
                                    </p>
                                </div>
                                {/* Card 2 */}
                                <div className="group relative p-10 bg-inverse-surface text-inverse-on-surface flex flex-col justify-between min-h-[400px] transition-custom">
                                    <span className="font-label-caps text-primary-fixed-dim">
                                        01 // PRECISION
                                    </span>
                                    <div>
                                        <h3 className="font-headline-md text-headline-md mb-4 text-white">
                                            Algorithmic Depth
                                        </h3>
                                        <p className="font-body-md opacity-70">
                                            Moving beyond surface metrics to
                                            uncover the latent patterns that
                                            drive global markets.
                                        </p>
                                    </div>
                                </div>
                                {/* Card 3 */}
                                <div className="group relative p-10 bg-surface-container-high border border-outline-variant/15 flex flex-col justify-between min-h-[400px] transition-custom hover:border-primary/40">
                                    <span className="font-label-caps text-primary">
                                        02 // CLARITY
                                    </span>
                                    <div>
                                        <h3 className="font-headline-md text-headline-md mb-4">
                                            Human Interface
                                        </h3>
                                        <p className="font-body-md text-on-surface-variant">
                                            Sophisticated data visualizations
                                            that distill millions of variables
                                            into actionable leadership insights.
                                        </p>
                                    </div>
                                </div>
                                {/* Card 4 */}
                                <div className="md:col-span-2 relative overflow-hidden min-h-[400px] border border-outline-variant/15 group">
                                    <img
                                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                        alt="A macro photograph of an advanced AI processor core glowing with subtle golden light. Fine crystalline patterns and microscopic circuitry are visible, rendered with a shallow depth of field. The aesthetic is extremely high-end, using a palette of deep espresso blacks and shimmering bronze. The image feels tactile and intricate, representing the marriage of precision engineering and enlightened wisdom."
                                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuAvoXx2KWOj4Hl-ce3zFGds7cjbgQ_7jMQ-gdvKFMFEw6ki6NkR6sDKzOmizovf5-kq1fEbUogsxw-UpOUlUiDHaY6Y3XtDDy1CnF-9nhKDbvylu5ISlnQFBCVS1pYuvZH909MI5u9CukBUfOaMx0ZuyzGaC4MVyElFJoK67dcodEsYKtZ5NfDdrhVCaYBldkcfMHYZqgGHLwx3YJ1sAjET8hhKfxZYvYYWndo8XSAELN3o0qbR8QckhyEg8xZH_C_oSxcwnLeYkak"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent"></div>
                                    <div className="absolute bottom-10 left-10">
                                        <h3 className="font-headline-lg text-headline-lg mb-2">
                                            Technological Sovereignty
                                        </h3>
                                        <p className="font-body-md text-on-surface-variant max-w-sm">
                                            Own your data. Own your future.
                                            Zilios provides the tools to
                                            maintain digital independence.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </>
                ) : (
                    <>
                        {/* Zilios | Intelligence Dashboard Section */}
                        <div className="pt-12 pb-margin-desktop max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
                            {/* Header Section */}
                            <div className="mb-12 reveal-on-scroll transition-all duration-1000 opacity-0 translate-y-10">
                                <h1 className="font-display-lg text-display-lg-mobile md:text-display-lg text-on-surface mb-4 leading-tight">
                                    Intelligence Dashboard
                                </h1>
                                <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
                                    Real-time predictive analytics and platform
                                    efficiency metrics powered by Zilios Core.
                                </p>
                            </div>

                            {/* KPI Cards Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter mb-margin-desktop">
                                {/* KPI 1: Growth */}
                                <div className="bg-inverse-surface p-8 rounded-xl border border-outline/10 flex flex-col justify-between group hover:border-primary/40 transition-colors reveal-on-scroll opacity-0 translate-y-10">
                                    <div className="flex justify-between items-start mb-6">
                                        <span className="font-label-caps text-secondary-fixed-dim">
                                            MRR Growth (MoM)
                                        </span>
                                        <span className="material-symbols-outlined text-primary-fixed-dim">
                                            trending_up
                                        </span>
                                    </div>
                                    <div>
                                        <div className="font-headline-lg text-headline-lg text-inverse-on-surface mb-4">
                                            +34.2%
                                        </div>
                                        <div className="h-12 w-full flex items-end gap-1.5">
                                            <div className="w-full h-4 bg-primary/20 rounded-sm"></div>
                                            <div className="w-full h-6 bg-primary/30 rounded-sm"></div>
                                            <div className="w-full h-5 bg-primary/40 rounded-sm"></div>
                                            <div className="w-full h-8 bg-primary/60 rounded-sm"></div>
                                            <div className="w-full h-10 bg-primary rounded-sm"></div>
                                        </div>
                                    </div>
                                </div>

                                {/* KPI 2: Efficiency */}
                                <div className="bg-inverse-surface p-8 rounded-xl border border-outline/10 flex flex-col justify-between group hover:border-primary/40 transition-colors reveal-on-scroll opacity-0 translate-y-10 delay-75">
                                    <div className="flex justify-between items-start mb-6">
                                        <span className="font-label-caps text-secondary-fixed-dim">
                                            Task Success Rate
                                        </span>
                                        <span className="material-symbols-outlined text-primary-fixed-dim">
                                            bolt
                                        </span>
                                    </div>
                                    <div>
                                        <div className="font-headline-lg text-headline-lg text-inverse-on-surface mb-4">
                                            99.87%
                                        </div>
                                        <div className="h-12 w-full flex items-end gap-1.5">
                                            <div className="w-full h-8 bg-primary rounded-sm"></div>
                                            <div className="w-full h-10 bg-primary rounded-sm"></div>
                                            <div className="w-full h-9 bg-primary/70 rounded-sm"></div>
                                            <div className="w-full h-11 bg-primary rounded-sm"></div>
                                            <div className="w-full h-10 bg-primary/90 rounded-sm"></div>
                                        </div>
                                    </div>
                                </div>

                                {/* KPI 3: Latency */}
                                <div className="bg-inverse-surface p-8 rounded-xl border border-outline/10 flex flex-col justify-between group hover:border-primary/40 transition-colors reveal-on-scroll opacity-0 translate-y-10 delay-150">
                                    <div className="flex justify-between items-start mb-6">
                                        <span className="font-label-caps text-secondary-fixed-dim">
                                            Avg API Latency
                                        </span>
                                        <span className="material-symbols-outlined text-primary-fixed-dim">
                                            speed
                                        </span>
                                    </div>
                                    <div>
                                        <div className="font-headline-lg text-headline-lg text-inverse-on-surface mb-4">
                                            142ms
                                        </div>
                                        <div className="h-12 w-full flex items-end gap-1.5">
                                            <div className="w-full h-4 bg-primary/20 rounded-sm"></div>
                                            <div className="w-full h-5 bg-primary/30 rounded-sm"></div>
                                            <div className="w-full h-3 bg-primary/20 rounded-sm"></div>
                                            <div className="w-full h-4 bg-primary/30 rounded-sm"></div>
                                            <div className="w-full h-2 bg-primary/20 rounded-sm"></div>
                                        </div>
                                    </div>
                                </div>

                                {/* KPI 4: Reach */}
                                <div className="bg-inverse-surface p-8 rounded-xl border border-outline/10 flex flex-col justify-between group hover:border-primary/40 transition-colors reveal-on-scroll opacity-0 translate-y-10 delay-200">
                                    <div className="flex justify-between items-start mb-6">
                                        <span className="font-label-caps text-secondary-fixed-dim">
                                            Active Agents
                                        </span>
                                        <span className="material-symbols-outlined text-primary-fixed-dim">
                                            dns
                                        </span>
                                    </div>
                                    <div>
                                        <div className="font-headline-lg text-headline-lg text-inverse-on-surface mb-4">
                                            482
                                        </div>
                                        <div className="h-12 w-full flex items-end gap-1.5">
                                            <div className="w-full h-4 bg-primary/20 rounded-sm"></div>
                                            <div className="w-full h-6 bg-primary/40 rounded-sm"></div>
                                            <div className="w-full h-8 bg-primary/60 rounded-sm"></div>
                                            <div className="w-full h-10 bg-primary/80 rounded-sm"></div>
                                            <div className="w-full h-12 bg-primary rounded-sm"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Main Analytics Section */}
                            <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter reveal-on-scroll opacity-0 translate-y-10">
                                {/* Large Data Viz */}
                                <div className="lg:col-span-2 bg-inverse-surface rounded-xl border border-outline/10 overflow-hidden">
                                    <div className="p-8 border-b border-outline/10 flex justify-between items-center">
                                        <div>
                                            <h3 className="font-headline-md text-headline-md text-inverse-on-surface">
                                                Predictive Agent Capacity
                                            </h3>
                                            <p className="font-label-caps text-secondary-fixed-dim mt-1">
                                                Weekly Executions (Millions)
                                            </p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button className="p-2 border border-outline/20 rounded-lg text-inverse-on-surface hover:bg-surface/10 transition-colors cursor-pointer flex items-center justify-center">
                                                <span className="material-symbols-outlined text-lg">
                                                    filter_list
                                                </span>
                                            </button>
                                            <button className="p-2 border border-outline/20 rounded-lg text-inverse-on-surface hover:bg-surface/10 transition-colors cursor-pointer flex items-center justify-center">
                                                <span className="material-symbols-outlined text-lg">
                                                    download
                                                </span>
                                            </button>
                                        </div>
                                    </div>
                                    <div className="p-8 h-[400px] relative">
                                        {/* Visual Placeholder for Complex Chart */}
                                        <div className="absolute inset-x-8 bottom-8 top-16 flex items-end justify-between animate-fade-in">
                                            <div
                                                className="w-8 chart-gradient-gold border-t-2 border-primary h-[40%]"
                                                title="40M"
                                            ></div>
                                            <div
                                                className="w-8 chart-gradient-gold border-t-2 border-primary h-[55%]"
                                                title="55M"
                                            ></div>
                                            <div
                                                className="w-8 chart-gradient-gold border-t-2 border-primary h-[45%]"
                                                title="45M"
                                            ></div>
                                            <div
                                                className="w-8 chart-gradient-gold border-t-2 border-primary h-[70%]"
                                                title="70M"
                                            ></div>
                                            <div
                                                className="w-8 chart-gradient-gold border-t-2 border-primary h-[60%]"
                                                title="60M"
                                            ></div>
                                            <div
                                                className="w-8 chart-gradient-gold border-t-2 border-primary h-[85%]"
                                                title="85M"
                                            ></div>
                                            <div
                                                className="w-8 chart-gradient-gold border-t-2 border-primary h-[75%]"
                                                title="75M"
                                            ></div>
                                            <div
                                                className="w-8 chart-gradient-gold border-t-2 border-primary h-[95%]"
                                                title="95M"
                                            ></div>
                                            <div
                                                className="w-8 chart-gradient-gold border-t-2 border-primary h-[80%]"
                                                title="80M"
                                            ></div>
                                            <div
                                                className="w-8 chart-gradient-gold border-t-2 border-primary h-[90%]"
                                                title="90M"
                                            ></div>
                                        </div>
                                        {/* Grid Lines */}
                                        <div className="absolute inset-x-8 top-16 bottom-8 border-b border-outline/10 flex flex-col justify-between pointer-events-none">
                                            <div className="border-t border-outline/5 w-full"></div>
                                            <div className="border-t border-outline/5 w-full"></div>
                                            <div className="border-t border-outline/5 w-full"></div>
                                            <div className="border-t border-outline/5 w-full"></div>
                                        </div>
                                    </div>
                                </div>

                                {/* Insights Column */}
                                <div className="space-y-gutter flex flex-col justify-between">
                                    <div className="bg-surface-container border border-outline/10 p-8 rounded-xl flex-1 flex flex-col justify-between">
                                        <div>
                                            <span className="font-label-caps text-primary mb-4 block">
                                                AI Insight
                                            </span>
                                            <h4 className="font-headline-md text-headline-md text-on-surface mb-2">
                                                Resource Optimization
                                            </h4>
                                            <p className="font-body-md text-on-surface-variant leading-relaxed">
                                                Current GPU cluster utilization
                                                is at 84%. Moving non-critical
                                                training tasks to off-peak hours
                                                could reduce compute spend by
                                                18.4%.
                                            </p>
                                        </div>
                                        <button
                                            onClick={() =>
                                                setIsEnquiryOpen(true)
                                            }
                                            className="w-full py-4 border border-outline text-on-surface font-label-caps hover:bg-on-surface hover:text-surface transition-all rounded-lg cursor-pointer mt-6"
                                        >
                                            Apply Optimization
                                        </button>
                                    </div>
                                    <div className="bg-inverse-surface border border-outline/10 p-8 rounded-xl overflow-hidden relative group min-h-[160px] flex flex-col justify-center">
                                        <div className="relative z-10">
                                            <span className="font-label-caps text-primary-fixed-dim mb-4 block">
                                                Security Audit
                                            </span>
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-full border border-primary/40 flex items-center justify-center animate-pulse">
                                                    <span className="material-symbols-outlined text-primary-fixed-dim">
                                                        security
                                                    </span>
                                                </div>
                                                <div>
                                                    <div className="text-inverse-on-surface font-headline-md">
                                                        Nominal State
                                                    </div>
                                                    <div className="text-secondary-fixed-dim font-label-caps mt-1">
                                                        All sandboxes isolated
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="absolute -right-8 -bottom-8 opacity-10 group-hover:opacity-20 transition-opacity">
                                            <span className="material-symbols-outlined text-[120px] text-primary">
                                                gshield
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Bento Grid Bottom */}
                            <section className="mt-gutter grid grid-cols-1 md:grid-cols-4 gap-gutter reveal-on-scroll opacity-0 translate-y-10">
                                <div className="md:col-span-1 h-64 bg-surface-container rounded-xl border border-outline/10 p-6 flex flex-col justify-center items-center text-center group hover:border-primary/40 transition-colors">
                                    <span className="material-symbols-outlined text-4xl text-primary mb-4 transition-transform duration-500 group-hover:scale-110">
                                        savings
                                    </span>
                                    <div className="font-label-caps text-on-surface-variant mb-1">
                                        Compute Credits Saved
                                    </div>
                                    <div className="font-headline-lg text-headline-lg text-on-surface">
                                        ₹12.4L
                                    </div>
                                </div>
                                <div className="md:col-span-3 h-64 relative overflow-hidden rounded-xl border border-outline/10 group">
                                    <img
                                        alt="Global Reach Map"
                                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuCsy18l9hmvFv93nISJ98js7InSyG3pPrCqnKVLtxA-bVjY-RmaZ_LBpTwl1NSS7KLfubYZNOR7jQQ-5w_q7W7U4TUbG5Puxmkk0pbM-Te-_rLDDWAXnxEGvq8E3RlX58NMOc_ctPaI7Gi3-5zCkeXFI6m-8TTu1v3_r87l0Nch633b41yNg8Bw2ikOQ3X7LBXQskc96ELQt7fmucGXfBGU7XinolZG7okuh5NOQqdAETVfQSmAEVbwhjhxKZjvDGUy5JJzCHDrQro"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface/95 via-inverse-surface/40 to-transparent p-8 flex flex-col justify-end">
                                        <h3 className="font-headline-md text-headline-md text-inverse-on-surface mb-2">
                                            Global Agent Deployments
                                        </h3>
                                        <p className="font-body-md text-secondary-fixed-dim max-w-lg leading-relaxed">
                                            Monitoring 142 active agent runtimes
                                            with sub-millisecond network
                                            precision across 4 redundant cloud
                                            regions.
                                        </p>
                                    </div>
                                </div>
                            </section>
                        </div>
                    </>
                )}
            </main>

            {/* Footer */}
            <footer className="bg-surface-container mt-margin-desktop border-t border-outline-variant/15">
                <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-16">
                    <div className="flex flex-col md:flex-row justify-between items-start gap-12 mb-16">
                        <div className="max-w-xs">
                            <div
                                className="flex items-center gap-3 mb-6 cursor-pointer"
                                onClick={() => {
                                    setActiveTab("Solutions");
                                    window.scrollTo({
                                        top: 0,
                                        behavior: "smooth",
                                    });
                                }}
                            >
                                <img
                                    alt="ZILIOS Logo"
                                    className="h-8 w-8 object-contain"
                                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDJrOwrMNTxHPHlAMIfTHS0WJV_JQogvnF52a9J5bDdBE_8e3B5zqRBbRBIwlCId98zq7kcrvF1SVjRVRBEvv7TzODwwCzO_ziUboNPu7j9Uo4GQNtNq_twJuvfcpX407Zeh6zDBJdUepRrbsZSokec8ghBWGLIfaI3iYONzwEx73yeA2gEycQN01zoPMFsBxUS8E4Uar5mN371J1cy3xf_7FXvMMblI5rhiBjRmZ1itBh2llhGzqWdVmlWVku6qIEziGsDVFdq53I"
                                />
                                <span className="font-headline-md text-headline-md font-bold text-on-surface">
                                    ZILIOS
                                </span>
                            </div>
                            <p className="font-body-md text-on-secondary-fixed-variant leading-relaxed">
                                Pioneering the intersection of algorithmic
                                precision and human legacy.
                            </p>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-12">
                            <div>
                                <h5 className="font-label-caps text-primary mb-6">
                                    Navigation
                                </h5>
                                <ul className="space-y-4">
                                    <li>
                                        <a
                                            className="font-body-md text-on-secondary-fixed-variant hover:text-primary transition-colors cursor-pointer"
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                setActiveTab("Solutions");
                                                window.scrollTo({
                                                    top: 0,
                                                    behavior: "smooth",
                                                });
                                            }}
                                        >
                                            Solutions
                                        </a>
                                    </li>
                                    <li>
                                        <a
                                            className="font-body-md text-on-secondary-fixed-variant hover:text-primary transition-colors cursor-pointer"
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                setActiveTab("Vision");
                                            }}
                                        >
                                            Vision
                                        </a>
                                    </li>
                                    <li>
                                        <a
                                            className="font-body-md text-on-secondary-fixed-variant hover:text-primary transition-colors cursor-pointer"
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                setActiveTab("Solutions");
                                                setTimeout(() => {
                                                    const el =
                                                        document.getElementById(
                                                            "intelligence",
                                                        );
                                                    if (el) {
                                                        const yOffset = -80;
                                                        const y =
                                                            el.getBoundingClientRect()
                                                                .top +
                                                            window.pageYOffset +
                                                            yOffset;
                                                        window.scrollTo({
                                                            top: y,
                                                            behavior: "smooth",
                                                        });
                                                    }
                                                }, 100);
                                            }}
                                        >
                                            Intelligence Report
                                        </a>
                                    </li>
                                </ul>
                            </div>
                            <div>
                                <h5 className="font-label-caps text-primary mb-6">
                                    Legal
                                </h5>
                                <ul className="space-y-4">
                                    <li>
                                        <a
                                            className="font-body-md text-on-secondary-fixed-variant hover:text-primary transition-colors underline underline-offset-4"
                                            href="#"
                                        >
                                            Privacy Policy
                                        </a>
                                    </li>
                                    <li>
                                        <a
                                            className="font-body-md text-on-secondary-fixed-variant hover:text-primary transition-colors"
                                            href="#"
                                        >
                                            Ethics Statement
                                        </a>
                                    </li>
                                </ul>
                            </div>
                            <div>
                                <h5 className="font-label-caps text-primary mb-6">
                                    Company
                                </h5>
                                <ul className="space-y-4">
                                    <li>
                                        <a
                                            className="font-body-md text-on-secondary-fixed-variant hover:text-primary transition-colors cursor-pointer"
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                setIsEnquiryOpen(true);
                                            }}
                                        >
                                            Contact
                                        </a>
                                    </li>
                                    <li>
                                        <a
                                            className="font-body-md text-on-secondary-fixed-variant hover:text-primary transition-colors cursor-pointer"
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                setActiveTab("Solutions");
                                                setTimeout(() => {
                                                    const el =
                                                        document.getElementById(
                                                            "careers",
                                                        );
                                                    if (el) {
                                                        const yOffset = -80;
                                                        const y =
                                                            el.getBoundingClientRect()
                                                                .top +
                                                            window.pageYOffset +
                                                            yOffset;
                                                        window.scrollTo({
                                                            top: y,
                                                            behavior: "smooth",
                                                        });
                                                    }
                                                }, 100);
                                            }}
                                        >
                                            Careers
                                        </a>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <div className="pt-12 border-t border-outline-variant/15 flex flex-col md:flex-row justify-between items-center gap-6">
                        <p className="font-body-md text-on-secondary-fixed-variant/60 text-sm">
                            © 2026 Zilios Intelligence. All rights reserved.
                        </p>
                        <div className="flex gap-6">
                            <a
                                className="text-on-secondary-fixed-variant hover:text-primary transition-opacity opacity-80 hover:opacity-100"
                                href="#"
                            >
                                <span className="material-symbols-outlined text-lg">
                                    language
                                </span>
                            </a>
                            <a
                                className="text-on-secondary-fixed-variant hover:text-primary transition-opacity opacity-80 hover:opacity-100"
                                href="#"
                            >
                                <span className="material-symbols-outlined text-lg">
                                    public
                                </span>
                            </a>
                        </div>
                    </div>
                </div>
            </footer>

            {/* Corporate Enquiry Modal */}
            {isEnquiryOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-lg animate-fade-in">
                    <div className="bg-background border border-outline-variant/20 rounded-2xl w-full max-w-lg p-8 shadow-2xl relative overflow-hidden">
                        <button
                            onClick={() => setIsEnquiryOpen(false)}
                            className="absolute top-6 right-6 text-on-surface-variant hover:text-on-surface cursor-pointer"
                        >
                            <span className="material-symbols-outlined">
                                close
                            </span>
                        </button>

                        {enquirySuccess ? (
                            <div className="text-center py-10 flex flex-col items-center justify-center">
                                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6 text-primary">
                                    <span className="material-symbols-outlined text-3xl font-bold animate-pulse">
                                        done
                                    </span>
                                </div>
                                <h3 className="font-display-lg text-2xl text-on-surface mb-4">
                                    Request Received
                                </h3>
                                <p className="text-on-surface-variant max-w-sm">
                                    We have received your enquiry. A Zilios
                                    representative will contact your office via
                                    secure channels shortly.
                                </p>
                            </div>
                        ) : (
                            <div>
                                <h3 className="font-display-lg text-2xl text-on-surface mb-2">
                                    Request Private Access
                                </h3>
                                <p className="text-on-surface-variant text-sm mb-6">
                                    Please provide your details below to
                                    schedule an integration audit.
                                </p>

                                <form
                                    onSubmit={handleFormSubmit}
                                    className="space-y-4"
                                >
                                    <div>
                                        <label className="block text-xs font-label-caps text-primary mb-1">
                                            Corporate Tier
                                        </label>
                                        <select
                                            name="tier"
                                            value={formData.tier}
                                            onChange={handleInputChange}
                                            className="w-full bg-surface-container-low border border-outline-variant/25 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary text-on-surface"
                                        >
                                            <option>
                                                Strategic Integration
                                            </option>
                                            <option>
                                                Neural Ecosystem Setup
                                            </option>
                                            <option>
                                                Full Enterprise Suite
                                            </option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-label-caps text-primary mb-1">
                                            Full Name
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            placeholder="e.g. Director of Analytics"
                                            className={`w-full bg-surface-container-low border ${formErrors.name ? "border-error" : "border-outline-variant/25"} rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary text-on-surface`}
                                        />
                                        {formErrors.name && (
                                            <p className="text-error text-xs mt-1">
                                                {formErrors.name}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-label-caps text-primary mb-1">
                                            Corporate Email
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            placeholder="name@corporation.com"
                                            className={`w-full bg-surface-container-low border ${formErrors.email ? "border-error" : "border-outline-variant/25"} rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary text-on-surface`}
                                        />
                                        {formErrors.email && (
                                            <p className="text-error text-xs mt-1">
                                                {formErrors.email}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-label-caps text-primary mb-1">
                                            Company / Organization
                                        </label>
                                        <input
                                            type="text"
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            placeholder="e.g. Zilios Global Labs"
                                            className={`w-full bg-surface-container-low border ${formErrors.company ? "border-error" : "border-outline-variant/25"} rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary text-on-surface`}
                                        />
                                        {formErrors.company && (
                                            <p className="text-error text-xs mt-1">
                                                {formErrors.company}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-label-caps text-primary mb-1">
                                            Message / Requirements
                                        </label>
                                        <textarea
                                            rows="3"
                                            name="message"
                                            value={formData.message}
                                            onChange={handleInputChange}
                                            placeholder="Specify focus areas or legacy system integrations..."
                                            className="w-full bg-surface-container-low border border-outline-variant/25 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary text-on-surface resize-none"
                                        ></textarea>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full burnished-gold-gradient text-on-primary py-4 rounded-lg font-label-caps font-bold transition-all duration-300 hover:scale-[1.01] active:scale-95 inset-glow shadow-md shadow-primary/10 mt-6 flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                        {isSubmitting ? (
                                            <span className="w-5 h-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin"></span>
                                        ) : (
                                            "Submit Secure Inquiry"
                                        )}
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Methodology Drawer */}
            {isMethodologyOpen && (
                <div className="fixed inset-0 z-50 flex justify-end bg-background/60 backdrop-blur-sm animate-fade-in">
                    {/* Backdrop Click */}
                    <div
                        className="absolute inset-0 -z-10"
                        onClick={() => setIsMethodologyOpen(false)}
                    ></div>

                    <div className="bg-background border-l border-outline-variant/20 w-full max-w-xl h-full p-8 md:p-12 shadow-2xl relative overflow-y-auto flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-center mb-10">
                                <h3 className="font-display-lg text-2xl text-on-surface">
                                    Zilios Methodology
                                </h3>
                                <button
                                    onClick={() => setIsMethodologyOpen(false)}
                                    className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                                >
                                    <span className="material-symbols-outlined">
                                        close
                                    </span>
                                </button>
                            </div>

                            <p className="text-on-surface-variant text-sm mb-8 leading-relaxed">
                                Our onboarding methodology integrates enterprise
                                data securely and builds customized neural
                                networks calibrated for high-integrity
                                decision-making.
                            </p>

                            {/* Detailed Accordion-style layout */}
                            <div className="space-y-6">
                                <div className="p-5 rounded-xl border border-outline-variant/15 bg-surface-container-lowest">
                                    <div className="flex justify-between items-start gap-4 mb-2">
                                        <span className="text-xs font-label-caps bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-bold">
                                            STAGE 01
                                        </span>
                                        <span className="text-xs text-on-surface-variant/60 font-label-caps">
                                            Duration: 2-3 Weeks
                                        </span>
                                    </div>
                                    <h4 className="font-headline-md text-base text-on-surface font-bold mb-2">
                                        Cognitive Mapping &amp; Discovery
                                    </h4>
                                    <p className="text-on-surface-variant text-sm leading-relaxed">
                                        We coordinate with your security and
                                        product architects to map local database
                                        formats, data schema, and key legacy
                                        pipelines. We establish security
                                        protocols and container-based isolation.
                                    </p>
                                </div>

                                <div className="p-5 rounded-xl border border-outline-variant/15 bg-surface-container-lowest">
                                    <div className="flex justify-between items-start gap-4 mb-2">
                                        <span className="text-xs font-label-caps bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-bold">
                                            STAGE 02
                                        </span>
                                        <span className="text-xs text-on-surface-variant/60 font-label-caps">
                                            Duration: 4-6 Weeks
                                        </span>
                                    </div>
                                    <h4 className="font-headline-md text-base text-on-surface font-bold mb-2">
                                        Custom Core Training
                                    </h4>
                                    <p className="text-on-surface-variant text-sm leading-relaxed">
                                        Dedicated server clusters prepare a
                                        domain-specific model using your secure
                                        historical reports. We fine-tune LLMs
                                        and semantic embeddings under
                                        zero-leakage constraints.
                                    </p>
                                </div>

                                <div className="p-5 rounded-xl border border-outline-variant/15 bg-surface-container-lowest">
                                    <div className="flex justify-between items-start gap-4 mb-2">
                                        <span className="text-xs font-label-caps bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-bold">
                                            STAGE 03
                                        </span>
                                        <span className="text-xs text-on-surface-variant/60 font-label-caps">
                                            Duration: Ongoing
                                        </span>
                                    </div>
                                    <h4 className="font-headline-md text-base text-on-surface font-bold mb-2">
                                        Prestige Deployment
                                    </h4>
                                    <p className="text-on-surface-variant text-sm leading-relaxed">
                                        The platform is set live on your private
                                        cloud with live telemetry. Zilios
                                        provides continuous optimization and
                                        federated learning updates.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => {
                                setIsMethodologyOpen(false);
                                setIsEnquiryOpen(true);
                            }}
                            className="w-full burnished-gold-gradient text-on-primary py-4 rounded-lg font-label-caps font-bold transition-all duration-300 hover:scale-[1.01] active:scale-95 inset-glow shadow-md shadow-primary/10 mt-12 cursor-pointer"
                        >
                            Request Private Onboarding Call
                        </button>
                    </div>
                </div>
            )}

            {/* Career Application Modal */}
            {isCareersOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-lg animate-fade-in">
                    <div className="bg-background border border-outline-variant/20 rounded-2xl w-full max-w-lg p-8 shadow-2xl relative overflow-hidden">
                        <button
                            onClick={() => setIsCareersOpen(false)}
                            className="absolute top-6 right-6 text-on-surface-variant hover:text-on-surface cursor-pointer"
                        >
                            <span className="material-symbols-outlined">
                                close
                            </span>
                        </button>

                        {careerSuccess ? (
                            <div className="text-center py-10 flex flex-col items-center justify-center">
                                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6 text-primary">
                                    <span className="material-symbols-outlined text-3xl font-bold animate-pulse">
                                        done
                                    </span>
                                </div>
                                <h3 className="font-display-lg text-2xl text-on-surface mb-4">
                                    Application Received
                                </h3>
                                <p className="text-on-surface-variant max-w-sm mb-6 text-sm">
                                    Your application for{" "}
                                    <strong className="text-on-surface">
                                        {careerFormData.position}
                                    </strong>{" "}
                                    has been secure-logged.
                                </p>
                                <div className="p-4 bg-surface-container rounded-lg border border-outline-variant/15 w-full text-center">
                                    <span className="block text-[10px] font-label-caps text-on-surface-variant/60 uppercase">
                                        Application Reference
                                    </span>
                                    <span className="text-lg font-bold text-primary tracking-wider">
                                        {appReference}
                                    </span>
                                </div>
                                <p className="text-xs text-on-surface-variant/60 mt-6">
                                    Our recruiting council will contact you via
                                    secure communication channels.
                                </p>
                            </div>
                        ) : (
                            <div>
                                <h3 className="font-display-lg text-2xl text-on-surface mb-2">
                                    Apply for Vanguard Role
                                </h3>
                                <p className="text-on-surface-variant text-sm mb-6">
                                    Provide your portfolio details and upload
                                    your CV to join Zilios.
                                </p>

                                <form
                                    onSubmit={handleCareerSubmit}
                                    className="space-y-4"
                                >
                                    <div>
                                        <label className="block text-xs font-label-caps text-primary mb-1">
                                            Target Position
                                        </label>
                                        <select
                                            name="position"
                                            value={careerFormData.position}
                                            onChange={handleCareerInputChange}
                                            className="w-full bg-surface-container-low border border-outline-variant/25 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary text-on-surface"
                                        >
                                            <option>
                                                Principal AI Scientist
                                            </option>
                                            <option>
                                                Lead Cognitive Designer
                                            </option>
                                            <option>
                                                Senior Security Architect
                                            </option>
                                            <option>General Application</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-label-caps text-primary mb-1">
                                            Full Name
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={careerFormData.name}
                                            onChange={handleCareerInputChange}
                                            placeholder="e.g. Elena Rostova"
                                            className={`w-full bg-surface-container-low border ${careerFormErrors.name ? "border-error" : "border-outline-variant/25"} rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary text-on-surface`}
                                        />
                                        {careerFormErrors.name && (
                                            <p className="text-error text-xs mt-1">
                                                {careerFormErrors.name}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-label-caps text-primary mb-1">
                                            Corporate / Personal Email
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={careerFormData.email}
                                            onChange={handleCareerInputChange}
                                            placeholder="elena@university.edu or elena@corporation.com"
                                            className={`w-full bg-surface-container-low border ${careerFormErrors.email ? "border-error" : "border-outline-variant/25"} rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary text-on-surface`}
                                        />
                                        {careerFormErrors.email && (
                                            <p className="text-error text-xs mt-1">
                                                {careerFormErrors.email}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-label-caps text-primary mb-1">
                                            LinkedIn or Portfolio Link
                                        </label>
                                        <input
                                            type="text"
                                            name="link"
                                            value={careerFormData.link}
                                            onChange={handleCareerInputChange}
                                            placeholder="https://linkedin.com/in/elena-rostova"
                                            className={`w-full bg-surface-container-low border ${careerFormErrors.link ? "border-error" : "border-outline-variant/25"} rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary text-on-surface`}
                                        />
                                        {careerFormErrors.link && (
                                            <p className="text-error text-xs mt-1">
                                                {careerFormErrors.link}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-label-caps text-primary mb-1">
                                            Resume / CV (PDF/DOC up to 5MB)
                                        </label>

                                        {uploadedFile ? (
                                            <div className="flex items-center justify-between p-4 bg-surface-container rounded-lg border border-primary/20 animate-fade-in">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                                        <span className="material-symbols-outlined text-xl">
                                                            {uploadedFileObject &&
                                                            uploadedFileObject.name &&
                                                            uploadedFileObject.name.endsWith(
                                                                ".pdf",
                                                            )
                                                                ? "picture_as_pdf"
                                                                : "description"}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <p className="text-xs font-bold text-on-surface max-w-[220px] truncate">
                                                                {
                                                                    uploadedFile.name
                                                                }
                                                            </p>
                                                            {uploadedFileObject &&
                                                                uploadedFileObject.isDemo && (
                                                                    <span className="text-[9px] bg-tertiary/15 text-tertiary px-1.5 py-0.5 rounded font-label-caps font-bold">
                                                                        Demo
                                                                    </span>
                                                                )}
                                                        </div>
                                                        <p className="text-[10px] text-on-surface-variant/60">
                                                            {uploadedFile.size}
                                                        </p>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={removeUploadedFile}
                                                    className="p-1.5 rounded-full hover:bg-surface-variant/30 text-on-surface-variant hover:text-error transition-all cursor-pointer"
                                                >
                                                    <span className="material-symbols-outlined text-sm">
                                                        close
                                                    </span>
                                                </button>
                                            </div>
                                        ) : (
                                            <div
                                                onDragOver={handleDragOver}
                                                onDragLeave={handleDragLeave}
                                                onDrop={handleDrop}
                                                className={`border-2 border-dashed ${
                                                    isDragging
                                                        ? "border-primary bg-primary/5 scale-[1.01] shadow-lg shadow-primary/5"
                                                        : careerFormErrors.file
                                                          ? "border-error bg-error/5"
                                                          : "border-outline-variant/30 hover:border-primary/50 hover:bg-surface-container-low"
                                                } rounded-xl p-6 text-center cursor-pointer transition-all duration-300 relative group`}
                                            >
                                                <input
                                                    type="file"
                                                    accept=".pdf,.doc,.docx"
                                                    onChange={handleFileChange}
                                                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                                                />
                                                <div className="flex flex-col items-center justify-center pointer-events-none relative z-0">
                                                    <span
                                                        className={`material-symbols-outlined text-primary text-3xl mb-3 transition-transform duration-300 ${
                                                            isDragging
                                                                ? "scale-125 animate-bounce"
                                                                : "group-hover:scale-110"
                                                        }`}
                                                    >
                                                        cloud_upload
                                                    </span>
                                                    <p className="text-sm text-on-surface font-bold">
                                                        Drag & drop your resume
                                                        here, or{" "}
                                                        <span className="text-primary underline">
                                                            browse
                                                        </span>
                                                    </p>
                                                    <p className="text-xs text-on-surface-variant/60 mt-1">
                                                        Supports PDF, DOC, or
                                                        DOCX formats (up to 5MB)
                                                    </p>
                                                </div>
                                                <div className="mt-4 relative z-20">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            simulateFileUpload();
                                                        }}
                                                        className="text-[10px] bg-primary/10 text-primary px-3 py-1.5 rounded hover:bg-primary/20 transition-all font-bold font-label-caps inline-flex items-center gap-1 cursor-pointer border border-primary/20"
                                                    >
                                                        <span className="material-symbols-outlined text-xs">
                                                            science
                                                        </span>
                                                        Use Sample CV for Demo
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                        {careerFormErrors.file && (
                                            <p className="text-error text-xs mt-1">
                                                {careerFormErrors.file}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-label-caps text-primary mb-1">
                                            Statement of Intent (Optional)
                                        </label>
                                        <textarea
                                            rows="2"
                                            name="message"
                                            value={careerFormData.message}
                                            onChange={handleCareerInputChange}
                                            placeholder="Briefly state your alignment with our principles..."
                                            className="w-full bg-surface-container-low border border-outline-variant/25 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary text-on-surface resize-none"
                                        ></textarea>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isCareersSubmitting}
                                        className="w-full burnished-gold-gradient text-on-primary py-4 rounded-lg font-label-caps font-bold transition-all duration-300 hover:scale-[1.01] active:scale-95 inset-glow shadow-md shadow-primary/10 mt-6 flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                        {isCareersSubmitting ? (
                                            <span className="w-5 h-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin"></span>
                                        ) : (
                                            "Submit Secure Application"
                                        )}
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            )}
            <Analytics />
        </div>
    );
}
