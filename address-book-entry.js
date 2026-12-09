class AddressBookEntry extends HTMLElement {

    static get observedAttributes() {
        return ["dark-mode"];
    }

    constructor() {
        super();
        this.attachShadow({ mode: "open" });
        this.isSubmitting = false;
    }

    connectedCallback() {
        this.render();
        this.updateTheme();

        console.log("[Address Book Widget] Initialized");
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (name === "dark-mode") {
            this.updateTheme();
        }
    }

    updateTheme() {
        const darkMode =
            this.getAttribute("dark-mode") === "true";

        this.style.setProperty(
            "--widget-background",
            darkMode ? "#242424" : "#ffffff"
        );

        this.style.setProperty(
            "--widget-text",
            darkMode ? "#ffffff" : "#242424"
        );

        this.style.setProperty(
            "--widget-border",
            darkMode ? "#777777" : "#999999"
        );
    }

    render() {

        this.shadowRoot.innerHTML = `
            <style>

                :host {
                    display: inline-block;
                    font-family: Arial, sans-serif;
                }

                .container {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    position: relative;
                    padding: 4px;
                }

                input {
                    width: 150px;
                    height: 32px;
                    box-sizing: border-box;
                    padding: 6px 10px;
                    border: 1px solid var(--widget-border);
                    border-radius: 6px;
                    background: var(--widget-background);
                    color: var(--widget-text);
                    font-size: 13px;
                }

                button {
                    height: 32px;
                    padding: 6px 14px;
                    background: #0078D4;
                    color: white;
                    border: none;
                    border-radius: 6px;
                    font-size: 13px;
                    cursor: pointer;
                    white-space: nowrap;
                }

                button:hover {
                    background: #005FA3;
                }

                button:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .status {
                    font-size: 12px;
                    max-width: 240px;
                    overflow-wrap: anywhere;
                }

                .success {
                    color: #16833B;
                }

                .error {
                    color: #D93636;
                }

                .info {
                    color: var(--widget-text);
                }

            </style>

            <div class="container">

                <input
                    id="phoneNumber"
                    type="tel"
                    aria-label="Phone number"
                    placeholder="Enter phone number"
                    autocomplete="off"
                    maxlength="30"
                />

                <button id="addNumber">
                    Add Number
                </button>

                <span
                    id="status"
                    class="status"
                    role="status"
                    aria-live="polite"
                ></span>

            </div>
        `;

        this.shadowRoot
            .getElementById("addNumber")
            .addEventListener("click", () => {
                this.addNumber();
            });

        this.shadowRoot
            .getElementById("phoneNumber")
            .addEventListener("keydown", (event) => {

                if (event.key === "Enter") {
                    event.preventDefault();
                    this.addNumber();
                }

            });
    }

    normalizeNumber(value) {

        // Reject letters and unexpected characters.
        if (!/^[0-9+().\s-]+$/.test(value)) {
            return null;
        }

        // Remove formatting characters.
        let number = value.replace(/\D/g, "");

        // Remove leading North American country code.
        if (
            number.length === 11 &&
            number.startsWith("1")
        ) {
            number = number.substring(1);
        }

        // Require exactly 10 digits.
        if (!/^\d{10}$/.test(number)) {
            return null;
        }

        return number;
    }

    setStatus(message, type = "info") {

        const status =
            this.shadowRoot.getElementById("status");

        status.textContent = message;
        status.className = "status " + type;
    }

    async addNumber() {

        if (this.isSubmitting) {
            return;
        }

        const input =
            this.shadowRoot.getElementById("phoneNumber");

        const button =
            this.shadowRoot.getElementById("addNumber");

        const number =
            this.normalizeNumber(input.value.trim());

        if (!number) {
            this.setStatus(
                "Enter a valid 10-digit number.",
                "error"
            );
            return;
        }

        // Retrieve values from Desktop Layout.
        const accessToken =
            this.getAttribute("access-token");

        const orgId =
            this.getAttribute("org-id");

        const dataCenter =
            (this.getAttribute("data-center") || "")
                .trim()
                .toLowerCase();

        console.log(
            "[Address Book Widget] Raw data center:",
            this.getAttribute("data-center")
        );
        
        console.log(
            "[Address Book Widget] Normalized data center:",
            dataCenter
        );
        
        const addressBookId =
            this.getAttribute("address-book-id");

        // Validate configuration.
        if (
            !accessToken ||
            !orgId ||
            !dataCenter ||
            !addressBookId ||
            [accessToken, orgId, dataCenter, addressBookId]
                .some(value => value.startsWith("$STORE"))
        ) {

            this.setStatus(
                "Widget configuration incomplete.",
                "error"
            );

            return;
        }

        // Prevent unexpected API host construction.
        if (!/^[a-z]{2}\d{1,2}$/.test(dataCenter)) {

            this.setStatus(
                "Invalid data center configuration.",
                "error"
            );

            return;
        }

        // Construct the regional API URL.
        const url =
            `https://api.wxcc-${dataCenter}.cisco.com` +
            `/organization/${encodeURIComponent(orgId)}` +
            `/address-book/${encodeURIComponent(addressBookId)}` +
            `/entry`;

        // Construct the request body.
        const payload = {
            name: number,
            number: number
        };

        this.isSubmitting = true;
        button.disabled = true;
        input.disabled = true;
        button.textContent = "Adding...";

        this.setStatus("");

        try {

            console.log(
                "[Address Book Widget] Sending POST request"
            );

            const response = await fetch(url, {

                method: "POST",

                redirect: "error",

                headers: {
                    "Authorization": `Bearer ${accessToken}`,
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },

                body: JSON.stringify(payload)

            });

            console.log(
                "[Address Book Widget] HTTP status:",
                response.status
            );

            if (!response.ok) {

                switch (response.status) {

                    case 400:
                        throw new Error(
                            "Invalid request (400)."
                        );

                    case 401:
                        throw new Error(
                            "Authentication failed (401)."
                        );

                    case 403:
                        throw new Error(
                            "Permission denied (403)."
                        );

                    case 404:
                        throw new Error(
                            "Address book not found (404)."
                        );

                    case 409:
                        throw new Error(
                            "Entry conflict (409)."
                        );

                    case 429:
                        throw new Error(
                            "Too many requests (429)."
                        );

                    default:
                        throw new Error(
                            `API error (${response.status}).`
                        );
                }
            }

            this.setStatus(
                "Number added successfully!",
                "success"
            );

            input.value = "";

        } catch (error) {

            console.error(
                "[Address Book Widget]",
                error.message
            );

            this.setStatus(
                error.message || "Unable to add number.",
                "error"
            );

        } finally {

            this.isSubmitting = false;
            button.disabled = false;
            input.disabled = false;
            button.textContent = "Add Number";

        }
    }
}

// Register the custom web component.
if (!customElements.get("address-book-entry")) {

    customElements.define(
        "address-book-entry",
        AddressBookEntry
    );

    console.log(
        "[Address Book Widget] Component registered"
    );
}
