module.exports = async function handler(request, response) {
    const method = request.method || "GET";
    if (!["GET", "POST", "DELETE"].includes(method)) {
        response.setHeader("Allow", "GET, POST, DELETE");
        return response.status(405).json({ message: "Method not allowed" });
    }

    const backendApiUrl = process.env.BACKEND_API_URL;
    if (!backendApiUrl) {
        return response.status(503).json({
            message: "Backend is not configured. Set BACKEND_API_URL to the deployed Spring Boot API origin."
        });
    }

    const path = Array.isArray(request.query.path)
        ? request.query.path
        : typeof request.query.path === "string"
            ? [request.query.path]
            : [];
    if (
        path[0] !== "students"
        || path.length > 2
        || (path.length === 2 && !/^\d+$/.test(path[1]))
    ) {
        return response.status(404).json({ message: "API route not found" });
    }

    let targetUrl;
    try {
        const backendUrl = new URL(backendApiUrl);
        if (!["http:", "https:"].includes(backendUrl.protocol)) {
            throw new TypeError("BACKEND_API_URL must use HTTP or HTTPS");
        }

        const studentPath = path.length === 2
            ? `/api/students/${path[1]}`
            : "/api/students";
        targetUrl = new URL(studentPath, backendUrl.origin);
        targetUrl.search = new URL(request.url, "http://localhost").search;
    } catch {
        return response.status(500).json({
            message: "BACKEND_API_URL must be a valid HTTP or HTTPS origin."
        });
    }

    const headers = { accept: request.headers.accept || "application/json" };
    if (request.headers["content-type"]) {
        headers["content-type"] = request.headers["content-type"];
    }

    const body = method === "POST"
        ? typeof request.body === "string" || Buffer.isBuffer(request.body)
            ? request.body
            : JSON.stringify(request.body ?? {})
        : undefined;

    try {
        const upstream = await fetch(targetUrl, { method, headers, body });
        const responseBody = Buffer.from(await upstream.arrayBuffer());
        response.status(upstream.status);
        response.setHeader("cache-control", "no-store");
        const contentType = upstream.headers.get("content-type");
        if (contentType) {
            response.setHeader("content-type", contentType);
        }
        return response.send(responseBody);
    } catch (error) {
        console.error("Spring Boot API request failed", error);
        return response.status(502).json({
            message: "Could not reach the Spring Boot backend."
        });
    }
};
