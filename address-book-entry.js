console.log("[Address Book Widget] Script loaded");

class AddressBookEntry extends HTMLElement {

    constructor() {
        super();
        console.log("[Address Book Widget] Constructor called");
    }

    connectedCallback() {

        console.log("[Address Book Widget] Component connected");

        this.innerHTML = `
            <div style="
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 4px;
            ">
                <input
                    id="phoneNumber"
                    type="tel"
                    placeholder="Enter phone number"
                    style="
                        width: 150px;
                        padding: 8px;
                        border: 1px solid #999;
                        border-radius: 4px;
                    "
                />

                <button
                    id="addNumber"
                    style="
                        background: #0078D4;
                        color: white;
                        border: none;
                        padding: 8px 12px;
                        border-radius: 4px;
                        cursor: pointer;
                        white-space: nowrap;
                    "
                >
                    Add Number
                </button>
            </div>
        `;

        this.querySelector("#addNumber")
            .addEventListener("click", () => {

                const number =
                    this.querySelector("#phoneNumber").value;

                alert("Entered number: " + number);

            });

        console.log("[Address Book Widget] Rendering complete");
    }
}

// Register the custom web component
if (!customElements.get("address-book-entry")) {

    customElements.define(
        "address-book-entry",
        AddressBookEntry
    );

    console.log("[Address Book Widget] Component registered");
}
