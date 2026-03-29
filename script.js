import { GoogleGenAI } from "@google/genai";

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// DOM Elements
const inputSection = document.getElementById('input-section');
const loadingSection = document.getElementById('loading-section');
const outputSection = document.getElementById('output-section');
const generatorForm = document.getElementById('generator-form');
const blogContent = document.getElementById('blog-content');
const loadingStatus = document.getElementById('loading-status');
const progressFill = document.getElementById('progress-fill');

// Sidebar Elements
const primaryKwEl = document.getElementById('primary-kw');
const secondaryKwsEl = document.getElementById('secondary-kws');
const lsiKwsEl = document.getElementById('lsi-kws');
const wordCountEl = document.getElementById('word-count');
const kdFill = document.getElementById('kd-fill');
const kdValue = document.getElementById('kd-value');

// Action Buttons
const btnBack = document.getElementById('btn-back');
const btnNewBlog = document.getElementById('btn-new-blog');
const btnHistory = document.getElementById('btn-history');
const btnCopyHtml = document.getElementById('btn-copy-html');
const btnDownloadHtml = document.getElementById('btn-download-html');
const btnDownloadMd = document.getElementById('btn-download-md');
const modalOverlay = document.getElementById('modal-overlay');
const closeModal = document.getElementById('close-modal');
const modalBody = document.getElementById('modal-body');

// State
let currentArticle = null;
let history = JSON.parse(localStorage.getItem('estate_seo_history') || '[]');

// Event Listeners
generatorForm.addEventListener('submit', handleGenerate);
btnBack.addEventListener('click', showInput);
btnNewBlog.addEventListener('click', showInput);
btnHistory.addEventListener('click', toggleHistory);
closeModal.addEventListener('click', () => modalOverlay.classList.add('hidden'));
btnCopyHtml.addEventListener('click', copyHtml);
btnDownloadHtml.addEventListener('click', downloadHtml);
btnDownloadMd.addEventListener('click', downloadMd);

async function handleGenerate(e) {
    e.preventDefault();
    
    const topic = document.getElementById('topic').value;
    const location = document.getElementById('location').value;
    const blogType = document.getElementById('blog-type').value;
    const tone = document.getElementById('tone').value;

    if (!topic) return;

    showLoading();
    
    try {
        // Step 1: Keyword Research
        updateStatus("Analyzing SERP Trends & Keywords...", 20);
        const seoData = await performKeywordResearch(topic, location);
        updateSidebar(seoData);

        // Step 2: Generate Content
        updateStatus("Crafting SEO Masterpiece (3,000+ words)...", 50);
        const articleHtml = await generateArticle(topic, location, blogType, tone, seoData);
        
        // Step 3: Finalize
        updateStatus("Optimizing Images & Structure...", 90);
        currentArticle = {
            topic,
            location,
            blogType,
            tone,
            seoData,
            content: articleHtml,
            timestamp: new Date().toISOString()
        };

        saveToHistory(currentArticle);
        renderArticle(articleHtml);
        showOutput();
    } catch (error) {
        console.error("Generation failed:", error);
        alert("An error occurred while generating your article. Please try again.");
        showInput();
    }
}

async function performKeywordResearch(topic, location) {
    const prompt = `
        Act as a Senior SEO Specialist and Real Estate Analyst.
        Perform keyword research for a blog post about: "${topic}" in "${location}".
        
        Return a JSON object with:
        - primaryKeyword: The main target keyword.
        - secondaryKeywords: Array of 5-8 related keywords.
        - lsiKeywords: Array of 5-8 semantic keywords.
        - keywordDifficulty: Number (0-100).
        - searchVolume: String (e.g., "12.5K/mo").
        - metaTitle: SEO optimized title (max 60 chars).
        - metaDescription: SEO optimized description (max 160 chars).
        - urlSlug: SEO friendly URL slug.
    `;

    const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
            responseMimeType: "application/json"
        }
    });

    return JSON.parse(response.text);
}

async function generateArticle(topic, location, blogType, tone, seoData) {
    const prompt = `
        Act as a world-class Real Estate Content Writer and SEO Expert.
        Generate a highly detailed, professional, and persuasive long-form blog article.
        
        TOPIC: ${topic}
        LOCATION: ${location}
        BLOG TYPE: ${blogType}
        TONE: ${tone}
        PRIMARY KEYWORD: ${seoData.primaryKeyword}
        SECONDARY KEYWORDS: ${seoData.secondaryKeywords.join(', ')}
        
        REQUIREMENTS:
        1. LENGTH: Minimum 2,500 words. Be extremely detailed.
        2. STRUCTURE: Use H1, H2, H3 tags.
        3. IMAGES: Include 4-5 <img> tags with descriptive alt text and captions. Use placeholder URLs like: https://picsum.photos/seed/[keyword]/1200/600
        4. TABLE: Include at least one detailed comparison table (e.g., Area vs ROI vs Price).
        5. HIGHLIGHT BOXES: Include "Expert Tips", "Market Warnings", and "Investment Insights" boxes using <div class="highlight-box [tip|warning]">.
        6. FAQ: Include 6-8 FAQs at the end.
        7. CTA: End with a strong Call to Action.
        8. STYLE: Professional real estate authority. Avoid fluff. Use realistic data and trends for ${location} in 2026.
        
        OUTPUT FORMAT: Pure HTML (no <html> or <body> tags, just the content).
    `;

    const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
            // No responseMimeType here to get raw HTML/Markdown text
        }
    });

    // Clean up markdown code blocks if present
    let html = response.text;
    if (html.includes('```html')) {
        html = html.split('```html')[1].split('```')[0];
    } else if (html.includes('```')) {
        html = html.split('```')[1].split('```')[0];
    }
    
    return html;
}

function updateStatus(text, progress) {
    loadingStatus.innerText = text;
    progressFill.style.width = `${progress}%`;
}

function updateSidebar(data) {
    primaryKwEl.innerText = data.primaryKeyword;
    
    secondaryKwsEl.innerHTML = data.secondaryKeywords.map(kw => `<span class="tag">${kw}</span>`).join('');
    lsiKwsEl.innerHTML = data.lsiKeywords.map(kw => `<span class="tag">${kw}</span>`).join('');
    
    kdFill.style.width = `${data.keywordDifficulty}%`;
    kdValue.innerText = `${data.keywordDifficulty > 70 ? 'Hard' : data.keywordDifficulty > 40 ? 'Medium' : 'Easy'} (${data.keywordDifficulty}/100)`;
}

function renderArticle(html) {
    blogContent.innerHTML = html;
    
    // Calculate word count
    const text = blogContent.innerText || blogContent.textContent;
    const words = text.trim().split(/\s+/).length;
    wordCountEl.innerText = `${words.toLocaleString()} words`;
}

function showLoading() {
    inputSection.classList.add('hidden');
    outputSection.classList.add('hidden');
    loadingSection.classList.remove('hidden');
    updateStatus("Initializing AI Engine...", 5);
}

function showOutput() {
    loadingSection.classList.add('hidden');
    inputSection.classList.add('hidden');
    outputSection.classList.remove('hidden');
    window.scrollTo(0, 0);
}

function showInput() {
    outputSection.classList.add('hidden');
    loadingSection.classList.add('hidden');
    inputSection.classList.remove('hidden');
    window.scrollTo(0, 0);
}

function saveToHistory(article) {
    history.unshift(article);
    if (history.length > 10) history.pop();
    localStorage.setItem('estate_seo_history', JSON.stringify(history));
}

function toggleHistory() {
    modalBody.innerHTML = history.length ? history.map((item, index) => `
        <div class="history-item">
            <div>
                <h4>${item.topic}</h4>
                <p>${new Date(item.timestamp).toLocaleDateString()} | ${item.location}</p>
            </div>
            <button class="btn-outline" onclick="loadFromHistory(${index})">View</button>
        </div>
    `).join('') : '<p class="text-center">No history yet.</p>';
    
    modalOverlay.classList.remove('hidden');
}

window.loadFromHistory = (index) => {
    currentArticle = history[index];
    updateSidebar(currentArticle.seoData);
    renderArticle(currentArticle.content);
    modalOverlay.classList.add('hidden');
    showOutput();
};

// Export Functions
function copyHtml() {
    const html = blogContent.innerHTML;
    navigator.clipboard.writeText(html).then(() => {
        alert("HTML copied to clipboard!");
    });
}

function downloadHtml() {
    const html = `
<!DOCTYPE html>
<html>
<head>
    <title>${currentArticle.topic}</title>
    <style>
        body { font-family: sans-serif; max-width: 800px; margin: 40px auto; line-height: 1.6; padding: 20px; }
        img { width: 100%; border-radius: 8px; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
        th { background: #f4f4f4; }
        .highlight-box { background: #f9f9f9; border-left: 4px solid #333; padding: 15px; margin: 20px 0; }
    </style>
</head>
<body>
    ${blogContent.innerHTML}
</body>
</html>`;
    
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentArticle.seoData.urlSlug}.html`;
    a.click();
}

function downloadMd() {
    // Very basic HTML to MD conversion
    let md = `# ${currentArticle.topic}\n\n`;
    md += blogContent.innerText;
    
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentArticle.seoData.urlSlug}.md`;
    a.click();
}
