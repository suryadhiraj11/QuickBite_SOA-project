variable "subscription_id" {
  description = "Azure subscription ID."
  type        = string
}

variable "name" {
  description = "Prefix for Azure resource names."
  type        = string
  default     = "quickbite"
}

variable "location" {
  description = "Azure region for all resources."
  type        = string
  default     = "centralindia"
}

variable "vm_size" {
  description = "Azure VM SKU. The default has 2 vCPUs and 8 GiB RAM."
  type        = string
  default     = "Standard_D2s_v5"
}

variable "admin_username" {
  description = "SSH username."
  type        = string
  default     = "quickbite"
}

variable "ssh_public_key_path" {
  description = "Path to the SSH public key on the machine running Terraform."
  type        = string
  default     = "~/.ssh/id_ed25519.pub"
}

variable "ssh_source_cidr" {
  description = "Administrator's public IPv4 or IPv6 CIDR for SSH."
  type        = string

  validation {
    condition     = can(cidrhost(var.ssh_source_cidr, 0)) && !contains(["0.0.0.0/0", "::/0"], var.ssh_source_cidr)
    error_message = "Use a restricted administrator CIDR."
  }
}

variable "domain_name_label" {
  description = "Unique Azure public IP DNS label used for the HTTPS deployment."
  type        = string

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{1,61}[a-z0-9]$", var.domain_name_label))
    error_message = "Use 3–63 lowercase letters, digits or hyphens, beginning with a letter."
  }
}
