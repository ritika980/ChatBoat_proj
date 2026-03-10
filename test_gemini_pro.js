const axios = require('axios');
(async () => {
    try {
        const apiKey = 'AIzaSyDISqSwglo3I_k8cUgKAg2f2Iv9DRg3HyQ';
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
            {
                contents: [{ parts: [{ text: "Hello, confirm you are working." }] }]
            }
        );
        console.log("SUCCESS PRO:");
        console.log(response.data.candidates[0].content.parts[0].text);
    } catch (e) {
        console.error("FAILURE PRO:");
        console.error(e.response?.data || e.message);
    }
})();
